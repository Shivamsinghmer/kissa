import { z } from "zod";
import { demoRoom } from "../voices";
import { catalogue } from "../catalogue";
import { placedObjectSchema, type PlacedObject } from "../contracts/scene";
import { maxObjects, schema, type Scene } from "../scene";
import { isMarker, markerLimit, markerSchema, models, type DemoItem } from "./markers";

const origins: Record<Scene[number], [number, number]> = {
  floor: [0, 0],
  back: [0, -3],
  left: [-4, 0],
  right: [4, 0],
  neem: [-2.5, -1.7],
  charpai: [-1.5, 0],
  radio: [2, 1],
  matka: [1.05, -0.47],
  tulsi: [-1.08, -2.13],
  pump: [2.15, -2.18],
  trunk: [0.35, -2.33],
  chair: [2.65, -0.59],
  lantern: [-3.25, 1.1],
  tea: [0.85, 1.57],
};

// The fixture parser only adds assets, with at most two beds. Their ordinal
// stays fixed even when propose() inserts the floor at the front.
export function place(
  assets: Scene,
  existing: DemoItem[] = [],
): PlacedObject[] {
  const known = models(existing);
  let beds = 0;
  const next = assets.map((asset) => {
    const bed = asset === "charpai";
    const id = bed ? "bed-" + ++beds : asset + "-1";
    const [x, z] = origins[asset];
    return (
      known.find((item) => item.id === id) ?? {
        id,
        asset,
        x,
        z: bed ? (beds - 1) * 1.75 : z,
        rotation: 0,
        size: catalogue[asset].size,
      }
    );
  });
  // Existing v2 histories may have a bed where a new prop now belongs.
  for (const o of next) {
    if (!isProp(o) || existing.includes(o)) continue;
    const free = (x: number, z: number) =>
      ![...next, ...existing.filter(isMarker)].some(
        (other) =>
          other !== o &&
          (isProp(other) || other.asset === "charpai") &&
          Math.abs(x - other.x) < (o.size[0] + other.size[0]) / 2 + 0.04 &&
          Math.abs(z - other.z) < (o.size[2] + other.size[2]) / 2 + 0.04,
      );
    if (free(o.x, o.z)) continue;
    const spare = [
      [1.4, 2.25],
      [2.8, -0.5],
      [0.35, -1.25],
      [2.9, 2.25],
      [-2.8, 2.25],
    ].find(([x, z]) => free(x, z));
    if (spare) [o.x, o.z] = spare;
  }
  return next;
}
const isProp = (item: DemoItem) =>
  [
    "marker",
    "radio",
    "pump",
    "trunk",
    "tulsi",
    "matka",
    "chair",
    "lantern",
    "tea",
  ].includes(item.asset);

export const assetNames = (items: DemoItem[]) =>
  models(items).map((item) => item.asset);
export function placeWithMarkers(names: Scene, existing: DemoItem[]): DemoItem[] {
  return [...place(names, existing), ...existing.filter(isMarker)];
}
const maxSteps = 32;
export function appendStep(steps: DemoItem[][], next: DemoItem[]) {
  return [...steps, next].slice(-maxSteps);
}

const legacy = schema
  .array()
  .min(1)
  .max(9)
  // Older builds started either empty or with the narrated courtyard.
  .refine(
    (steps) =>
      steps[0].length === 0 || steps[0].join(",") === demoRoom.join(","),
  );
const snapshot = z.union([placedObjectSchema, markerSchema])
  .array()
  .max(maxObjects + markerLimit)
  .refine((items) => {
    const known = models(items);
    const expected = place(assetNames(known));
    return (
      known.length <= maxObjects && items.length - known.length <= markerLimit &&
      new Set(items.map((o) => o.id)).size === items.length &&
      items.filter((o) => o.asset === "charpai").length <= 2 &&
      known.every((o, i) => o.id === expected[i].id)
    );
  });
const history = snapshot.array().min(1).max(maxSteps);
const oldKey = "kissa:demo:v1";
const key = "kissa:demo:v2";
type Cache = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export function saveDemo(cache: Cache, steps: DemoItem[][]) {
  if (steps.length === 1 && !steps[0].length) cache.removeItem(key);
  else cache.setItem(key, JSON.stringify(steps));
  cache.removeItem(oldKey);
}
export function loadDemo(cache: Cache): DemoItem[][] {
  const current = cache.getItem(key);
  if (current !== null) return history.parse(JSON.parse(current));
  const old = cache.getItem(oldKey);
  if (old === null) return [[]];
  const migrated = history.parse(
    legacy.parse(JSON.parse(old)).map((assets) => place(assets)),
  );
  // A full browser cache should still allow reading the previous version.
  try {
    saveDemo(cache, migrated);
  } catch {
    /* Leave v1 intact. Retry on the next edit. */
  }
  return migrated;
}

const notesKey = "kissa:demo:notes:v1";
// The sentence behind each step rides in its own key, so the history format
// above stays exactly what older builds wrote.
export function saveNotes(cache: Cache, notes: string[]) {
  if (notes.length <= 1) cache.removeItem(notesKey);
  else cache.setItem(notesKey, JSON.stringify(notes.slice(0, maxSteps)));
}
export function loadNotes(cache: Cache): string[] {
  try {
    const raw = cache.getItem(notesKey);
    const parsed = raw === null ? null : JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed
          .slice(0, maxSteps)
          .map((note) => (typeof note === "string" ? note : ""))
      : [];
  } catch {
    return [];
  }
}

export const directions = {
  left: [-0.25, 0],
  right: [0.25, 0],
  back: [0, -0.25],
  forward: [0, 0.25],
} as const;
export type Direction = keyof typeof directions;

/** Resolve only the subject and optional direction. The user chooses the ID. */
export function bedCommand(input: string): { direction?: Direction } | null {
  if (
    !/\b(?:move|shift|slide|khiskao|hatao)\b|खिसका|सरका/i.test(input) ||
    !/\b(?:charpais?|beds?|khaat|khat)\b|चारपाई|खाट/i.test(input) ||
    /\b(?:remove|delete|not|don't|nahi|without)\b|नहीं|(?:^|[\s\p{P}])मत(?=$|[\s\p{P}])/iu.test(input)
  )
    return null;
  if (/\bleft\b|बाए|बाईं|बाएँ/i.test(input)) return { direction: "left" };
  if (/\bright\b|दाए|दाईं|दाएँ/i.test(input)) return { direction: "right" };
  if (/\bback(?:ward)?\b|पीछे/i.test(input)) return { direction: "back" };
  if (/\bforward\b|आगे/i.test(input)) return { direction: "forward" };
  return {};
}

export function nudge(items: DemoItem[], id: string, direction: Direction) {
  const bed = items.find((o) => o.id === id);
  if (!bed || bed.asset !== "charpai") return null;
  const [dx, dz] = directions[direction];
  const x = bed.x + dx,
    z = bed.z + dz;
  const halfX = bed.size[0] / 2,
    halfZ = bed.size[2] / 2;
  if (Math.abs(x) + halfX > 3.9 || Math.abs(z) + halfZ > 2.9) return null;

  // Keep the tree base clear. Its leaves overhang the beds.
  const overlaps = (cx: number, cz: number, w: number, d: number) =>
    Math.abs(x - cx) < halfX + w / 2 && Math.abs(z - cz) < halfZ + d / 2;
  if (
    items.some((o) =>
      o.asset === "neem"
        ? overlaps(o.x, o.z, 0.46, 0.46)
        : o.id !== id && (isProp(o) || o.asset === "charpai") &&
          overlaps(o.x, o.z, o.size[0], o.size[2]),
    )
  )
    return null;
  return items.map((item) => (item === bed ? { ...item, x, z } : item));
}
