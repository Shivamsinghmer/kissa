import { interiors, type InteriorAsset, type Furniture } from "./interiors";
import { z } from "zod";
import { place } from "./demo";
import { assets } from "../scene";
import type { PlacedObject } from "../contracts/scene";

export const roomType = z.enum(["kitchen", "bedroom", "living", "none"]);
export type Room = z.infer<typeof roomType>;
const upperSchema = z
  .object({ left: roomType, right: roomType, back: roomType })
  .strict();
export const firstFloor: z.infer<typeof upperSchema> = {
  left: "none",
  right: "living",
  back: "bedroom",
};
export const rise = 3.32;
export const foot = { x: 8.42, z: 3.8 },
  landing = { x: 3.03, z: 3.8 };
export const homeSchema = z.object({
  upper: upperSchema.optional(),
  setting: z.enum(["village", "city"]),
  finish: z.enum(["ochre", "blue", "rose"]),
  left: roomType,
  right: roomType,
  back: roomType,
});
export type Home = z.infer<typeof homeSchema>;
export const defaultHome: Home = {
  setting: "village",
  finish: "ochre",
  left: "kitchen",
  right: "bedroom",
  back: "living",
};
export const wings = ["left", "back", "right"] as const;
export const centers = { left: [-6, 0], right: [6, 0], back: [0, -5] } as const;
export const rooms = {
  kitchen: ["Kitchen", "रसोई"],
  living: ["Sitting room", "बैठक"],
  bedroom: ["Bedroom", "शयनकक्ष"],
  none: ["Wall", "दीवार"],
};
export function describeHome(
  text: string,
  home: Home,
  editingUpper = false,
): Home | null {
  const s = text.toLowerCase(),
    next = { ...home };
  if (/\b(no|not|without|nahi|remove|delete)\b|नहीं/.test(s)) return null;
  const downsize = /single[- ]store?y|one (?:floor|store?y)|एक मंज़?िल/i.test(s);
  const multi =
    /\b(?:2|two|double|multi)[ -]?(?:floors?|stor(?:ey|y|ie)s?(?:ed)?)\b|\b(?:upstairs|upper floor|first floor|second floor|top floor|upper level|on top)\b|ऊपर|दो मंज़?िल|पहली मंज़?िल|ऊपरी/i;
  if (
    /\b(?:[3-9]|\d{2,}|three|four|five|third|fourth)[ -]?(?:floors?|stor(?:ey|y|ie)s?(?:ed)?)\b/.test(
      s,
    ) ||
    (downsize && multi.test(s))
  )
    return null;
  if (downsize) delete next.upper;
  else if (multi.test(s)) next.upper = { ...(home.upper ?? firstFloor) };
  let matched =
    downsize ||
    multi.test(s) ||
    /village|gaon|gaav|गाँव|गांव|city|town|sheher|shahar|शहर/.test(s);
  if (/village|gaon|gaav|गाँव|गांव/.test(s)) next.setting = "village";
  if (/city|town|sheher|shahar|शहर/.test(s)) next.setting = "city";
  if (/blue|neel|नील/.test(s)) next.finish = "blue";
  if (/pink|rose|gulabi|गुलाबी/.test(s)) next.finish = "rose";
  if (/ochre|yellow|peela|पील/.test(s)) next.finish = "ochre";
  for (const part of s.split(/,|\band\b|और|\baur\b|[.;।]/)) {
    const side = /left|baay|bayi|बाई|बाय/.test(part)
      ? "left"
      : /right|daay|dayi|दाई|दाय/.test(part)
        ? "right"
        : /back|behind|peeche|पीछे/.test(part)
          ? "back"
          : null;
    const room = /kitchen|rasoi|रसोई/.test(part)
      ? "kitchen"
      : /bedroom|सोने|शयन/.test(part)
        ? "bedroom"
        : /living|sitting|baithak|बैठक/.test(part)
          ? "living"
          : /wall|दीवार/.test(part)
            ? "none"
            : null;
    const upstairs =
      (editingUpper &&
        !!next.upper &&
        !/ground floor|downstairs|नीचे|भूतल/.test(part)) ||
      /upstairs|upper floor|first floor|second floor|top floor|upper level|on top|ऊपर|ऊपरी|पहली मंज़?िल/.test(
        part,
      );
    if (room && upstairs && next.upper) {
      next.upper = { ...next.upper, [side ?? "back"]: room };
      matched = true;
    } else if (room && side) {
      matched = true;
      next[side] = room;
    }
  }
  return matched || home.finish !== next.finish ? next : null;
}
type Layout = [InteriorAsset | "radio" | "matka", number, number, boolean?][];
// A side wing has a doorway halfway along one long wall. The wide back
// room opens to the south. Keep its approach clear for both directions.
const layouts: Record<Exclude<Room, "none">, { side: Layout; back: Layout }> = {
  kitchen: {
    side: [
      ["matka", 1.27, 2.27, true],
      ["stove", -0.88, -2.3],
      ["sink", 0.44, -2.3],
      ["fridge", 1.51, -2.32],
      ["pantry", -0.91, 2.5, true],
    ],
    back: [
      ["matka", 3.28, -1.24],
      ["stove", -1.12, -1.26],
      ["sink", 0.2, -1.26],
      ["fridge", -2.54, -1.35],
      ["pantry", 1.99, -1.52],
    ],
  },
  bedroom: {
    side: [
      ["bed", -0.22, -1.49],
      ["nightstand", 1.14, -2.39],
      ["wardrobe", -1.04, 2.36, true],
      ["vanity", 0.91, 2.42, true],
    ],
    back: [
      ["bed", -2.06, -0.62],
      ["nightstand", -0.68, -1.34],
      ["wardrobe", 2.75, -1.36],
      ["vanity", 1.06, -1.39],
    ],
  },
  living: {
    side: [
      ["radio", 1.21, 2.45, true],
      ["sofa", -0.59, -2.2],
      ["television", -0.58, 2.34, true],
      ["album", -0.8, -0.94],
      ["bookcase", 1.25, -2.48],
    ],
    back: [
      ["radio", 3.13, -1.31],
      ["sofa", -1.4, -1.2],
      ["television", 1.69, -1.37],
      ["album", -2.04, 0.19],
      ["bookcase", -3.29, -1.53],
    ],
  },
};
export function furnished(home: Home, scene: PlacedObject[]) {
  const items: (PlacedObject | Furniture)[] = scene.length
    ? scene.slice()
    : place([...assets, "charpai"]);
  if (!items.some((o) => o.asset === "floor")) items.push(...place(["floor"]));
  for (const side of wings) {
    const room = home[side];
    if (room === "none") continue;
    const [x, z] = centers[side];
    const layout = layouts[room][side === "back" ? "back" : "side"];
    layout.forEach(([asset, dx, dz, reverse], i) => {
      // Preserve the original wing IDs for the first landmark in each room.
      const suffix = i ? asset : side === "left" ? 3 : side === "right" ? 4 : 5;
      const transform = {
        id: `${side}-${room}-${suffix}`,
        x: x + dx,
        z: z + dz,
        rotation: reverse ? Math.PI : 0,
      };
      if (asset === "matka" || asset === "radio")
        items.push({ ...place([asset])[0], ...transform });
      else
        items.push({
          ...transform,
          interior: true,
          asset,
          size: interiors[asset].size,
        });
    });
  }
  return items;
}
export function upperItems(home: Home) {
  if (!home.upper) return [];
  return furnished({ ...home, ...home.upper }, place(["floor"]))
    .filter((o) => o.asset !== "floor")
    .map((o) => ({ ...o, id: "upper-" + o.id }));
}
export type Block = [x: number, z: number, width: number, depth: number];
export function houseWalls(home: Home) {
  const walls: Block[] = [];
  for (const side of [-1, 1]) {
    walls.push([side * 2.55, 3, 2.9, 0.18]);
    const room = home[side < 0 ? "left" : "right"];
    if (room === "none") {
      walls.push([side * 4, 0, 0.18, 6]);
      continue;
    }
    for (const end of [-1, 1]) {
      walls.push(
        [side * 4, end * 1.95, 0.18, 2.1],
        [side * 6, end * 3, 4, 0.18],
      );
    }
    walls.push([side * 8, 0, 0.18, 6]);
  }
  if (home.back === "none") walls.push([0, -3, 8, 0.18]);
  else
    walls.push(
      [-2.7, -3, 2.6, 0.18],
      [2.25, -3, 3.5, 0.18],
      [-4, -5, 0.18, 4],
      [4, -5, 0.18, 4],
      [0, -7, 8, 0.18],
    );
  return walls;
}
export function inDistrict(x: number, z: number, home: Home) {
  // A loop around the family compound with a lane of shops across the road.
  return (
    (Math.abs(x) <= 3.86 && Math.abs(z) < 3.18) ||
    (home.left !== "none" && x >= -7.83 && x < 0 && Math.abs(z) < 2.83) ||
    (home.right !== "none" && x <= 7.83 && x > 0 && Math.abs(z) < 2.83) ||
    (home.back !== "none" && Math.abs(x) < 3.83 && z >= -6.83 && z < 0) ||
    (Math.abs(x) < 28 && z >= 2.8 && z < 12.45) ||
    (Math.abs(x) > 8.6 && Math.abs(x) < 13.6 && z >= -12 && z < 4) ||
    (Math.abs(x) <= 13.6 && z >= -12 && z <= -7.5)
  );
}
