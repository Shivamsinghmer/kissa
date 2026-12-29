import {
  destination,
  levelKey,
  origin,
  sides,
  type Arrangement,
  type Level,
  type Side,
} from "./arrangement";
import { floorBoard, type Board } from "./floorBoard";
import { featureFor } from "./homeFeatures";
import { floorNumber } from "./levels";
import type { Layout } from "./room";

export type RoomRemoval = {
  type: "removeRoom";
  replacement?: { id: string; label: string };
  section: number;
  upper: boolean;
  side: Side;
};
type Slot = Board["rooms"][number];

function identity(board: Board, slot: Slot) {
  return slot.feature
    ? "marker:" + slot.feature.item.id
    : "wing:" + origin(board.level, slot.side);
}

export function roomsOnFloor(layout: Layout, section: number, upper: boolean) {
  const board = floorBoard(layout, section, upper);
  if (!board) return [];
  const number = layout.find(
    (o) => o.asset === "marker" && o.section === section,
  );
  const floor = number?.asset === "marker" ? floorNumber(number.label) : 0;
  return board.rooms.flatMap((slot) => {
    const kind = slot.feature?.kind ?? slot.kind;
    if (kind === "none") return [];
    const inside = [...board.inside.values()].filter(
      (v) => v.upper === upper && v.side === slot.side,
    );
    const edit: RoomRemoval = {
      type: "removeRoom",
      section,
      upper,
      side: slot.side,
    };
    return [{ edit, kind, floor, inside, marker: slot.feature?.item.id }];
  });
}

// A shared preview contains layouts, not the sender's UI selection. Resolve
// the removed room against the saved display order, even after a wing swap.
export function removedRoom(before: Layout, after: Layout) {
  const ids = new Set(after.map((o) => o.id));
  for (const o of before) {
    if (o.asset !== "marker" || ids.has(o.id)) continue;
    const f = featureFor(o.label);
    if (!f) continue;
    const found = roomsOnFloor(before, o.section ?? 0, f.upper).find(
      (r) => r.marker === o.id,
    );
    if (found) return found;
  }
  const base = before.find((o) => o.asset === "floor");
  const next = after.find((o) => o.asset === "floor");
  if (
    base?.asset !== "floor" ||
    next?.asset !== "floor" ||
    !base.home ||
    !next.home
  )
    return;
  for (const upper of [false, true]) {
    const a = upper ? base.home.upper : base.home;
    const b = upper ? next.home.upper : next.home;
    if (!a || !b) continue;
    for (const side of sides) {
      if (a[side] === "none" || b[side] !== "none") continue;
      const shown = destination(base.arrangement?.[levelKey(0, upper)], side);
      return roomsOnFloor(before, 0, upper).find((r) => r.edit.side === shown);
    }
  }
}

export function removeRoom(
  layout: Layout,
  { section, upper, side, replacement }: RoomRemoval,
): Layout | null {
  const board = floorBoard(layout, section, upper);
  const picked = roomsOnFloor(layout, section, upper).find(
    (r) => r.edit.side === side,
  );
  if (!board?.base.home || !picked) return null;
  const { base, level } = board;
  const home = { ...board.base.home };
  const omit = new Set(picked.inside.map((v) => v.item.id));
  // Reuse the slot, never its identity. Keeping the marker in order also
  // preserves sections when this is the last room on a numbered floor.
  if (picked.marker && replacement) {
    const pieces = Object.fromEntries(Object.entries(level.pieces).filter(
      ([key]) => key[0] !== origin(level, side)[0],
    ));
    const arrangement = { ...base.arrangement, [levelKey(section, upper)]: { ...level, pieces } };
    return layout.filter(o => !omit.has(o.id)).map(o =>
      o === base ? { ...base, arrangement } :
      o.id === picked.marker && o.asset === "marker" ? { ...o, id: replacement.id, label: replacement.label } : o);
  }
  if (picked.marker) omit.add(picked.marker);
  else {
    const wing = origin(level, side);
    if (upper) home.upper = { ...home.upper!, [wing]: "none" };
    else home[wing] = "none";
  }
  const next: Layout = layout
    .filter((o) => !omit.has(o.id))
    .map((o) => (o === base ? { ...base, home } : o));
  const updated = floorBoard(next, section, upper);
  if (!updated) return null;

  // Landmark rooms fill vacant storage wings in order. Preserve each survivor's
  // displayed position and remap its furniture offsets to the new storage wing.
  const letters = new Map<string, string>();
  for (const slot of board.rooms) {
    if (!slot.occupied || slot.side === side) continue;
    const match = updated.rooms.find(
      (r) => r.occupied && identity(updated, r) === identity(board, slot),
    );
    if (!match) return null;
    letters.set(
      origin(level, slot.side)[0],
      origin(updated.level, match.side)[0],
    );
  }
  const pieces: Level["pieces"] = {};
  for (const [key, value] of Object.entries(level.pieces)) {
    const letter = letters.get(key[0]);
    if (letter) pieces[letter + key.slice(1)] = value;
  }
  const remaining = [...level.order].filter(
    (l) => ![...letters.values()].includes(l),
  );
  const order = [...level.order]
    .map((l) => letters.get(l) ?? remaining.shift())
    .join("") as Level["order"];
  const levels = {
    ...base.arrangement,
    [levelKey(section, upper)]: { order, pieces },
  };
  if (order === "lbr" && !Object.keys(pieces).length)
    delete levels[levelKey(section, upper)];

  // Closing the last room in a numbered section may leave a gap in the
  // bounded section indices. Keep object IDs and associated floor labels.
  const indices = [
    ...new Set(
      next.flatMap((o) =>
        o.asset === "marker" && o.section ? [o.section] : [],
      ),
    ),
  ].sort((a, b) => a - b);
  const index = new Map(indices.map((n, i) => [n, i + 1]));
  index.set(0, 0);
  const arrangement: Arrangement = {};
  for (const [key, value] of Object.entries(levels)) {
    const n = index.get(Number(key.slice(0, -1)));
    if (n !== undefined) arrangement[levelKey(n, key.endsWith("u"))] = value;
  }
  return next.map((o) => {
    if (o.asset === "marker" && o.section)
      return { ...o, section: index.get(o.section)! };
    if (o.asset !== "floor") return o;
    const floor: typeof o = { ...o, arrangement };
    if (!Object.keys(arrangement).length) delete floor.arrangement;
    return floor;
  });
}
