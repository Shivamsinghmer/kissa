import { KissaError } from "../contracts/rooms";
import { familyTargets } from "./family";
import {
  layoutSchema,
  preview,
  roomHistory,
  type Edit,
  type Layout,
} from "./room";

export const roomKey = "kissa:floor-plan:v1";
export type Pending = NonNullable<
  ReturnType<typeof roomHistory.parse>["pending"]
>;
export type SavedRoom = {
  revision: number;
  objects: Layout;
  canUndo: boolean;
  pending?: Pending;
};
export type Draft = { baseRevision: number; edit: Edit; objects: Layout };

export function proposeScene(room: SavedRoom, edit: Edit): Draft | null {
  const objects = preview(room.objects, edit);
  if (!objects || JSON.stringify(objects) === JSON.stringify(room.objects))
    return null;
  return { baseRevision: room.revision, edit, objects };
}

// Only local practice IDs get browser layout keys. Private IDs never fall back.
export function layoutKey(id: string) {
  if (id === "demo-home") return roomKey;
  if (!/^practice-[a-f0-9-]{36}$/.test(id))
    throw new KissaError("denied", "Unknown practice room");
  return roomKey + ":" + id;
}
export function roomStore(
  cache: Pick<Storage, "getItem" | "setItem">,
  roomKey = layoutKey("demo-home"),
) {
  type History = ReturnType<typeof roomHistory.parse>;
  function load(): History {
    const raw = cache.getItem(roomKey);
    return raw === null
      ? { revision: 0, steps: [[]] as Layout[] }
      : roomHistory.parse(JSON.parse(raw));
  }
  function snapshot({ revision, steps, pending }: History): SavedRoom {
    return {
      revision,
      objects: steps.at(-1)!,
      canUndo: steps.length > 1,
      pending,
    };
  }
  function write(history: History) {
    cache.setItem(roomKey, JSON.stringify(history));
    return snapshot(history);
  }
  // Practice memory writes use the same layout lock. Repeat on approval
  // because someone can still tell a story while a proposal is pending.
  function protect(history: History, next: Layout) {
    const before = history.steps.at(-1)!;
    if (!before.some((o) => o.asset === "floor" && o.home)) return;
    const prefix = layoutKey("demo-home") + ":";
    const id = roomKey.startsWith(prefix)
      ? roomKey.slice(prefix.length)
      : "demo-home";
    const kept = new Set(familyTargets(next).map((o) => o.id));
    for (const target of familyTargets(before)) {
      if (kept.has(target.id)) continue;
      const raw = cache.getItem("kissa:memories:v1:" + id + ":" + target.id);
      if (raw === null) continue;
      const memories = JSON.parse(raw);
      if (memories?.stories?.length !== 0 || memories?.questions?.length !== 0)
        throw new KissaError("invalid", "room_has_memories");
    }
  }
  function update(base: number, edit?: Edit) {
    const history = load();
    if (history.revision !== base || history.pending)
      throw new KissaError("stale_revision", "Refresh your preview.");
    if (edit) {
      const next = proposeScene(snapshot(history), edit);
      if (!next) throw new KissaError("invalid", "This change no longer fits.");
      protect(history, next.objects);
      history.steps = [...history.steps, next.objects].slice(-32);
    } else if (history.steps.length > 1) {
      protect(history, history.steps.at(-2)!);
      history.steps.pop();
    } else throw new KissaError("invalid", "Nothing to undo.");
    history.revision++;
    return write(history);
  }
  return {
    getScene: () => snapshot(load()),
    // Stored with the history so even an interrupted approval is all-or-nothing.
    share(pending: Pending) {
      const history = load();
      if (history.pending || pending.baseRevision !== history.revision)
        throw new KissaError("stale_revision", "Check the latest preview.");
      protect(history, pending.objects);
      history.pending = {
        ...pending,
        objects: layoutSchema.parse(pending.objects),
      };
      return write(history);
    },
    decide(id: string, decision: "accept" | "discard") {
      const history = load();
      const pending = history.pending;
      if (
        !pending ||
        pending.id !== id ||
        pending.baseRevision !== history.revision
      )
        throw new KissaError("stale_revision", "This preview has changed.");
      if (decision === "accept") {
        protect(history, pending.objects);
        history.steps = [...history.steps, pending.objects].slice(-32);
        history.revision++;
      }
      delete history.pending;
      return write(history);
    },
    reviewProposal: (draft: Draft, decision: "accept" | "discard") =>
      decision === "accept"
        ? update(draft.baseRevision, draft.edit)
        : snapshot(load()),
    undoScene: (revision: number) => update(revision),
  };
}
