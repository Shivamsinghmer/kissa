import { KissaError } from "../contracts/rooms";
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
  function update(base: number, edit?: Edit) {
    const history = load();
    if (history.revision !== base || history.pending)
      throw new KissaError("stale_revision", "Refresh your preview.");
    if (edit) {
      const next = proposeScene(snapshot(history), edit);
      if (!next) throw new KissaError("invalid", "This change no longer fits.");
      history.steps = [...history.steps, next.objects].slice(-32);
    } else if (history.steps.length > 1) history.steps.pop();
    else throw new KissaError("invalid", "Nothing to undo.");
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
