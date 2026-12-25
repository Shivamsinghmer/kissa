import { KissaError } from "../contracts/rooms";
import { preview, roomHistory, type Edit, type Layout } from "./room";

export const roomKey = "kissa:floor-plan:v1";
export type SavedRoom = { revision: number; objects: Layout; canUndo: boolean };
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
  function load() {
    const raw = cache.getItem(roomKey);
    return raw === null
      ? { revision: 0, steps: [[]] as Layout[] }
      : roomHistory.parse(JSON.parse(raw));
  }
  function snapshot({ revision, steps }: ReturnType<typeof load>): SavedRoom {
    return { revision, objects: steps.at(-1)!, canUndo: steps.length > 1 };
  }
  function update(base: number, edit?: Edit) {
    const history = load();
    if (history.revision !== base)
      throw new KissaError("stale_revision", "Refresh your preview.");
    if (edit) {
      const next = proposeScene(snapshot(history), edit);
      if (!next) throw new KissaError("invalid", "This change no longer fits.");
      history.steps = [...history.steps, next.objects].slice(-32);
    } else if (history.steps.length > 1) history.steps.pop();
    else throw new KissaError("invalid", "Nothing to undo.");
    history.revision++;
    cache.setItem(roomKey, JSON.stringify(history));
    return snapshot(history);
  }
  return {
    getScene: () => snapshot(load()),
    reviewProposal: (draft: Draft, decision: "accept" | "discard") =>
      decision === "accept"
        ? update(draft.baseRevision, draft.edit)
        : snapshot(load()),
    undoScene: (revision: number) => update(revision),
  };
}
