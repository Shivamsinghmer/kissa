import { z } from "zod";

export const sides = ["left", "back", "right"] as const;
export type Side = (typeof sides)[number];
const index = ["l", "b", "r"];
export const levelKey = (section: number, upper: boolean) =>
  section + (upper ? "u" : "g");

// A slot contains the original wing's letter. Persisting a permutation keeps
// both the original furniture IDs and each floor's memory namespace intact.
export const arrangementSchema = z.record(
  z.string().regex(/^(0|[1-9]\d{0,5})[gu]$/),
  z.strictObject({
    order: z.enum(["lbr", "lrb", "blr", "brl", "rlb", "rbl"]),
    pieces: z.record(
      z
        .string()
        .regex(
          /^[lbr]-(kitchen|bedroom|living)-(back|side)-(bed|nightstand|wardrobe|vanity|matka|stove|sink|fridge|pantry|radio|sofa|television|album|bookcase)$/,
        ),
      z.tuple([
        z.number().min(-4).max(4).multipleOf(0.25),
        z.number().min(-3).max(3).multipleOf(0.25),
      ]),
    ),
  }),
);
export type Arrangement = z.infer<typeof arrangementSchema>;
export type Level = Arrangement[string];
export const blankLevel: Level = { order: "lbr", pieces: {} };
export function origin(level: Level | undefined, side: Side): Side {
  return level ? sides[index.indexOf(level.order[sides.indexOf(side)])] : side;
}
export function destination(level: Level | undefined, side: Side): Side {
  return level ? sides[level.order.indexOf(index[sides.indexOf(side)])] : side;
}
export function displayLevel<T extends Record<Side, string>>(
  home: T,
  level?: Level,
): T {
  return {
    ...home,
    left: home[origin(level, "left")],
    right: home[origin(level, "right")],
    back: home[origin(level, "back")],
  };
}
export function pieceKey(
  level: Level | undefined,
  side: Side,
  room: string,
  asset: string,
) {
  return [
    origin(level, side)[0],
    room,
    side === "back" ? "back" : "side",
    asset,
  ].join("-");
}
export function swap(level: Level, from: Side, to: Side): Level {
  const order = level.order.split("");
  const a = sides.indexOf(from),
    b = sides.indexOf(to);
  [order[a], order[b]] = [order[b], order[a]];
  return { ...level, order: order.join("") as Level["order"] };
}
