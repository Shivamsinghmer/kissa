import { z } from "zod";
import {
  KissaError,
  type KissaClient,
  type SceneSnapshot,
} from "../contracts/rooms";
import {
  isKitchen,
  isOpening,
  layoutSchema,
  pendingSchema,
  readLegacy,
  type Layout,
} from "./room";
import { layoutKey, roomStore, type Draft, type SavedRoom } from "./roomStore";

export type RoomPort = Pick<
  KissaClient,
  "getScene" | "proposeScene" | "reviewProposal" | "undoScene"
>;
export type EditorRoom = SavedRoom & { canEdit: boolean; homeVersion?: 1; markerVersion?: 1; removalVersion?: 1 };
export type RoomAction =
  | { type: "approveDraft"; draft: Draft }
  | { type: "share"; draft: Draft }
  | { type: "accept" | "discard"; id: string }
  | { type: "undo" };

// This is an opt-in contract. The current asset-only API never advertises it.
// Version 1 proposals replace an ordered layout, including removal of openings.
const confirmed = z.object({
  removalVersion: z.literal(1).optional(),
  homeVersion: z.literal(1).optional(),
  markerVersion: z.literal(1).optional(),
  layoutVersion: z.literal(1),
  roomId: z.string(),
  revision: z.number().int().nonnegative(),
  objects: layoutSchema,
  pending: pendingSchema.nullish(),
  canEdit: z.boolean(),
  canUndo: z.boolean(),
});
export type ConfirmedLayout = z.infer<typeof confirmed>;

export function readRoom(id: string, data: SceneSnapshot): EditorRoom {
  if (id !== data.roomId) throw new KissaError("denied", "Wrong room.");
  if (!("layoutVersion" in data)) {
    // Never downgrade a malformed modern scene to default coordinates.
    if (!Number.isSafeInteger(data.revision) || data.revision < 0)
      throw new KissaError("invalid", "Invalid revision.");
    const objects = data.objects.some((o) => "size" in o)
      ? layoutSchema.parse(data.objects)
      : readLegacy(data);
    return { objects, revision: data.revision, canEdit: false, canUndo: false };
  }
  const { revision, objects, pending, canEdit, canUndo, homeVersion, markerVersion, removalVersion } =
    confirmed.parse(data);
  if (pending && pending.baseRevision !== revision)
    throw new KissaError("invalid", "Outdated preview.");
  return { revision, objects, pending: pending ?? undefined, canEdit, canUndo, homeVersion, markerVersion, ...(removalVersion && {removalVersion}) };
}

// Allocate identities once when publishing. Unchanged objects keep their IDs,
// and a new opening must reference the same wall after a round trip.
export function privateLayout(before: Layout, after: Layout): Layout {
  const existing = new Set(before.map((o) => o.id));
  const ids = new Map(
    after.map(({ id }) => [id, existing.has(id) ? id : crypto.randomUUID()]),
  );
  return after.map((item) => {
    const id = ids.get(item.id)!;
    if (!isOpening(item)) return { ...item, id };
    return {
      ...item,
      id,
      wallId: ids.get(item.wallId)!,
      ...(isKitchen(item) ? { kitchen: true as const } : {}),
    };
  });
}

function sameLayout(a: Layout, b: Layout) {
  // Schema parsing fixes property order independently of JSONB key ordering.
  return (
    JSON.stringify(layoutSchema.parse(a)) ===
    JSON.stringify(layoutSchema.parse(b))
  );
}

export async function commitRoom(
  client: RoomPort,
  id: string,
  room: EditorRoom,
  action: RoomAction,
  local: boolean,
): Promise<EditorRoom> {
  if (!room.canEdit) throw new KissaError("unavailable", "Read only.");
  const stale = () => new KissaError("stale_revision", "Check the room again.");
  const { revision, pending } = room;
  if(action.type==="approveDraft"){
    // Only decide the exact proposal whose revision, layout and IDs we
    // just verified. A concurrent decision fails closed in commitRoom.
    const shared=await commitRoom(client,id,room,{type:"share",draft:action.draft},local);
    return commitRoom(client,id,shared,{type:"accept",id:shared.pending!.id},local);
  }
  if (action.type === "share") {
    if (pending || action.draft.baseRevision !== revision) throw stale();
    const objects = local
      ? action.draft.objects
      : privateLayout(room.objects, action.draft.objects);
    const proposal = await client.proposeScene(id, revision, objects);
    if (
      proposal.roomId !== id ||
      proposal.status !== "pending" ||
      proposal.baseRevision !== revision ||
      !proposal.id
    )
      throw stale();
    const next = readRoom(id, await client.getScene(id));
    if (
      next.pending?.id !== proposal.id ||
      next.revision !== revision ||
      !sameLayout(next.pending.objects, objects) ||
      !sameLayout(next.objects, room.objects)
    )
      throw stale();
    return next;
  }
  if (action.type === "undo") {
    if (!room.canUndo || pending) throw stale();
  } else if (!pending || pending.id !== action.id) throw stale();

  const receipt =
    action.type === "undo"
      ? await client.undoScene(id, revision)
      : await client.reviewProposal(id, action.id, action.type);
  if (receipt.roomId !== id) throw new KissaError("denied", "Wrong room.");
  // A successful HTTP response (or a revision bump alone) proves no layout.
  const next = readRoom(id, await client.getScene(id));
  const expected = revision + (action.type === "discard" ? 0 : 1);
  if (
    !next.canEdit ||
    next.pending ||
    receipt.revision !== expected ||
    next.revision !== expected
  )
    throw stale();
  const matches =
    action.type === "undo"
      ? !sameLayout(next.objects, room.objects) &&
        sameLayout(next.objects, readRoom(id, receipt).objects)
      : sameLayout(
          next.objects,
          action.type === "discard" ? room.objects : pending!.objects,
        );
  if (!matches)
    throw new KissaError("unavailable", "Could not verify the saved layout.");
  return next;
}

// Only same-profile practice rooms. Locks serialize the revision check and write.
// Private UUIDs are rejected by layoutKey before storage can be read.
export function practicePort(
  id: string,
  cache: Storage,
  locks: LockManager,
): RoomPort {
  const key = layoutKey(id);
  const store = roomStore(cache, key);
  function check(roomId: string) {
    if (roomId !== id) throw new KissaError("denied", "Wrong room.");
  }
  const snapshot = (room: SavedRoom): ConfirmedLayout => ({
    ...room,
    homeVersion: 1,
    markerVersion: 1,
    layoutVersion: 1,
    roomId: id,
    canEdit: true,
  });
  return {
    async getScene(roomId) {
      check(roomId);
      return snapshot(store.getScene());
    },
    async proposeScene(roomId, baseRevision, changes) {
      check(roomId);
      const proposalId = crypto.randomUUID();
      await locks.request(key, () => {
        store.share({
          id: proposalId,
          baseRevision,
          objects: layoutSchema.parse(changes),
        });
      });
      return {
        id: proposalId,
        roomId,
        baseRevision,
        changes,
        status: "pending",
      };
    },
    async reviewProposal(roomId, proposalId, decision) {
      check(roomId);
      return locks.request(key, () =>
        snapshot(store.decide(proposalId, decision)),
      );
    },
    async undoScene(roomId, revision) {
      check(roomId);
      return locks.request(key, () => snapshot(store.undoScene(revision)));
    },
  };
}
