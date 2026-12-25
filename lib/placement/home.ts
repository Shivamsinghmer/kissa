import { z } from "zod";
import { place } from "./demo";
import { assets } from "../scene";
import type { PlacedObject } from "../contracts/scene";

export const roomType = z.enum(["kitchen", "bedroom", "living", "none"]);
export type Room = z.infer<typeof roomType>;
export const homeSchema = z.object({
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
export function describeHome(text: string, home: Home): Home | null {
  const s = text.toLowerCase(),
    next = { ...home };
  if (/\b(no|not|without|nahi|remove|delete)\b|नहीं/.test(s)) return null;
  let matched = /village|gaon|gaav|गाँव|गांव|city|town|sheher|shahar|शहर/.test(
    s,
  );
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
    if (room && side) {
      matched = true;
      next[side] = room;
    }
  }
  return matched || home.finish !== next.finish ? next : null;
}
export function furnished(home: Home, scene: PlacedObject[]) {
  const items = scene.length ? scene.slice() : place([...assets, "charpai"]);
  if (!items.some((o) => o.asset === "floor")) items.push(...place(["floor"]));
  for (const side of wings) {
    const room = home[side];
    if (room === "none") continue;
    const [x, z] = centers[side];
    const asset =
      room === "kitchen" ? "matka" : room === "bedroom" ? "charpai" : "radio";
    const item = place([asset])[0];
    items.push({
      ...item,
      id:
        side +
        "-" +
        room +
        "-" +
        (side === "left" ? 3 : side === "right" ? 4 : 5),
      x: x + (side === "back" ? -1.75 : 0),
      z: z - (room === "bedroom" ? 1.04 : 0.83),
    });
  }
  return items;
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
export function roomFurniture(home: Home) {
  const blocks: Block[] = [];
  for (const side of wings) {
    const [x, z] = centers[side];
    const room = home[side];
    if (room === "kitchen")
      blocks.push([x, z - (side === "back" ? 1.54 : 2.52), 3.4, 0.72]);
    if (room === "living")
      blocks.push([x, z - (side === "back" ? 1.42 : 2.32), 2.45, 0.93]);
    if (room === "bedroom")
      blocks.push([x + 1.36, z - (side === "back" ? 1.41 : 2.39), 0.88, 0.59]);
  }
  return blocks;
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
