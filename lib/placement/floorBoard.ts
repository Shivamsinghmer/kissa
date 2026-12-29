import {
  blankLevel,
  destination,
  levelKey,
  pieceKey,
  sides,
  swap,
  type Side,
} from "./arrangement";
import { centers, furnished, type Home } from "./home";
import { placeFeatures, sectionPlan } from "./homeFeatures";
import type { Layout } from "./room";

export type Shift =
  | { type: "wing"; from: Side; to: Side }
  | { type: "piece"; key: string; x: number; z: number }
  | { type: "loose"; id: string; x: number; z: number; rotation: number };

export function floorBoard(layout: Layout, section: number, upper: boolean) {
  const base = layout.find((o) => o.asset === "floor");
  if (base?.asset !== "floor" || !base.home || (upper && !base.home.upper))
    return;
  const markers = layout
    .filter((o) => o.asset === "marker")
    .filter((o) => (o.section ?? 0) === section);
  const level = base.arrangement?.[levelKey(section, upper)] ?? blankLevel;
  const home = sectionPlan(base.home, section);
  const view = placeFeatures(
    home,
    markers,
    upper ? undefined : level,
    upper ? level : undefined,
  );
  const display = view.display;
  const model: Home = upper ? { ...display, ...display.upper } : { ...display };
  const sets = view.onLevel(upper);
  // Duplicate standard rooms are saved as landmarks. Render their furniture
  // with the same recipe as the original, preserving the set's memory ID.
  for (const f of sets) {
    if (
      f.side &&
      (f.kind === "living" || f.kind === "bedroom" || f.kind === "kitchen")
    )
      model[f.side] = f.kind;
  }
  const [width, , depth] = base.size;
  const rooms = sides.map((side) => {
    const back = side === "back";
    const [cx, cz] = centers[side];
    const x = cx + (Math.sign(cx) * (width - 8)) / 2;
    const z = cz - (back ? (depth - 6) / 2 : 0);
    const feature = sets.find((f) => f.side === side);
    return {
      side,
      x,
      z,
      w: back ? 8 : 4,
      d: back ? 4 : 6,
      kind: model[side],
      feature,
      occupied: !!feature || model[side] !== "none",
    };
  });
  const pieces = furnished(model, [base], level)
    .slice(1)
    .map((o) => {
      const side = destination(level, o.id.split("-")[0] as Side);
      const room = rooms.find((r) => r.side === side)!;
      const key = pieceKey(level, side, model[side], o.asset);
      const [cx, cz] = centers[side];
      return {
        key,
        room,
        asset: o.asset,
        x: o.x - cx + room.x,
        z: o.z - cz + room.z,
        w: o.size[0],
        d: o.size[2],
      };
    });
  return { rooms, pieces, level, width, depth, base, inside:view.inside };
}
export type Board = NonNullable<ReturnType<typeof floorBoard>>;
export function withinRoom(board: Board, key: string, x: number, z: number) {
  const item = board.pieces.find((p) => p.key === key);
  if (!item || !Number.isFinite(x + z)) return false;
  const { room, w, d } = item;
  const dx = Math.abs(x - room.x),
    dz = Math.abs(z - room.z);
  if (dx + w / 2 > room.w / 2 - 0.04 || dz + d / 2 > room.d / 2 - 0.04)
    return false;
  // Leave the entrance clear on the inside edge.
  if (
    room.side === "back"
      ? dx < w / 2 + 0.72 && z - room.z + d / 2 > 1.35
      : dz < d / 2 + 0.72 &&
        (room.side === "left" ? x - room.x : room.x - x) + w / 2 > 1.35
  )
    return false;
  return !board.pieces.some(
    (p) =>
      p !== item &&
      p.room === room &&
      Math.abs(p.x - x) < (p.w + w) / 2 - 0.00001 &&
      Math.abs(p.z - z) < (p.d + d) / 2 - 0.00001,
  );
}
export function rearrange(
  layout: Layout,
  section: number,
  upper: boolean,
  change: Exclude<Shift, { type: "loose" }>,
): Layout | null {
  const board = floorBoard(layout, section, upper);
  if (!board) return null;
  const { base, level } = board;
  let next;
  if (change.type === "wing") {
    if (
      !board.rooms.find((r) => r.side === change.from)?.occupied ||
      change.from === change.to
    )
      return null;
    next = swap(level, change.from, change.to);
  } else {
    const item = board.pieces.find((p) => p.key === change.key);
    if (!item || !withinRoom(board, change.key, change.x, change.z))
      return null;
    const offset: [number, number] = [
      change.x - item.room.x,
      change.z - item.room.z,
    ];
    next = { ...level, pieces: { ...level.pieces, [change.key]: offset } };
  }
  const arrangement = { ...base.arrangement, [levelKey(section, upper)]: next };
  return layout.map((o) => (o === base ? { ...base, arrangement } : o));
}
