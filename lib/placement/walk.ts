import { featureFor } from "./homeFeatures";
import type { Furniture } from "./interiors";
import type { PlacedObject } from "../contracts/scene";
import type { NamedMarker } from "./markers";

export type Encounter =
  | (NamedMarker & { visit?: { width:number; depth:number; height:number; distance:number } })
  | PlacedObject
  | Furniture
  | (Omit<PlacedObject, "asset"> & {
      asset: "chai" | "flowers";
      name: [string, string];
    });
export const vendors: Encounter[] = [
  {
    asset: "chai",
    name: ["Ravi · Chai", "रवि · चाय"],
    id: "chai-stall",
    x: -14.5,
    z: 11.72,
    rotation: Math.PI,
    size: [0.65, 1.79, 0.56],
  },
  {
    asset: "flowers",
    name: ["Meera · Flowers", "मीरा · फूल"],
    id: "flowers-stall",
    x: 1.2,
    z: 11.1,
    rotation: Math.PI,
    size: [0.65, 1.72, 0.56],
  },
];
export type Spot = { x: number; z: number };
export const distance = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.z - b.z);
export function landmark(o: Encounter) {
  return !["floor", "left", "right", "back"].includes(o.asset);
}
import { type Home, type Block, inDistrict, houseWalls } from "./home";
export function terrace(home: Home) {
  const upper = home.upper;
  if (!upper) return () => false;
  const walls = houseWalls({ ...home, ...upper }).filter(
    ([, z, w]) => z !== 3 || w !== 2.9,
  );
  return ({ x, z }: Spot) => {
    const deck =
      (Math.abs(x) <= 4 && z >= -0.63 && z <= 1.34) ||
      (x >= -1.16 && x <= 0.38 && z >= -3.2 && z <= 0) ||
      (x >= 2.3 && x <= 3.78 && z >= 1 && z <= 4.28);
    const room =
      (z < -3 && z >= -6.75 && Math.abs(x) < 3.75 && upper.back !== "none") ||
      (Math.abs(z) < 2.74 &&
        Math.abs(x) >= 4 &&
        Math.abs(x) <= 7.75 &&
        upper[x < 0 ? "left" : "right"] !== "none");
    return (
      (room || deck) &&
      !walls.some(
        ([cx, cz, w, d]) =>
          Math.abs(x - cx) < w / 2 + 0.16 && Math.abs(z - cz) < d / 2 + 0.16,
      )
    );
  };
}
export function district(home: Home, screenedStairs=false) {
  const blocks: Block[] = [
    ...houseWalls(home),
    [0, 12.7, 60, 0.6],
    ...Array.from({ length: 8 }, (_, i): Block => [
      (i - 4) * 8 + 3.4,
      4.05,
      0.19,
      0.19,
    ]).filter((_, i) => !home.upper || (i !== 3 && i !== 4)),
    [-8.2, 5.05, 2.4, 1.23],
    [17.5, 5.05, 2.4, 1.23],
    [-6.7, 3.49, 1.25, 0.54],
    home.upper ? [5.8, 3.78, 4.56, 1.4] : [6.7, 3.49, 1.25, 0.54],
  ];
  return (p: Spot) =>
    inDistrict(p.x, p.z, home) &&
    !(screenedStairs && p.x>1.84 && p.x<7.99 && p.z>3 && p.z<6.18) &&
    !blocks.some(
      ([x, z, w, d]) =>
        Math.abs(p.x - x) < w / 2 + 0.16 && Math.abs(p.z - z) < d / 2 + 0.16,
    );
}
export function canStand(
  at: Spot,
  items: Encounter[],
  inside?: (p: Spot) => boolean,
) {
  return (
    (inside ? inside(at) : Math.abs(at.x) <= 3.75 && Math.abs(at.z) <= 2.75) &&
    !items.some((o) => {
      if (!landmark(o)) return false;
      if (o.asset === "neem") return distance(at, o) < 0.46;
      const space = o.asset === "marker" ? o.visit : undefined;
      if (space && o.asset === "marker" && featureFor(o.label)?.kind === "terrace") return false;
      return (
        Math.abs(at.x - o.x) < (space?.width ?? o.size[0]) / 2 + 0.17 &&
        Math.abs(at.z - o.z) < (space?.depth ?? o.size[2]) / 2 + 0.17
      );
    })
  );
}
export function entrance(items: Encounter[]) {
  for (let z = 2.65; z >= -2.65; z -= 0.25)
    for (let i = 0; i <= 28; i++) {
      const p = { x: (i % 2 ? -1 : 1) * Math.ceil(i / 2) * 0.25, z };
      if (canStand(p, items)) return p;
    }
  return { x: 0, z: 2.65 };
}

// Breadth-first search on the same quarter-metre grid as the editor.
// Choose a reachable viewing position even if a prop blocks the tap.
export function pathTo(
  start: Spot,
  goal: Spot,
  items: Encounter[],
  object?: Encounter,
  inside?: (p: Spot) => boolean,
) {
  const queue = [start],
    parents = [-1],
    seen = new Set(["0,0"]);
  let best = 0,
    score = Infinity;
  for (let i = 0; i < queue.length; i++) {
    const p = queue[i];
    const range = object?.asset === "marker" && object.visit ? object.visit.distance : object
      ? Math.max(
          1.1,
          Math.min(
            2.1,
            Math.max(
              object.size[1] * 1.27,
              "interior" in object ? object.size[0] * 0.91 : 0,
            ),
          ),
        )
      : 0;
    const cost = object
      ? Math.abs(distance(p, goal) - range) +
        0.58 * Math.abs(p.x - goal.x) +
        Math.max(0, (object.rotation === Math.PI ? -1 : 1) * (goal.z - p.z)) * 2
      : distance(p, goal);
    if (cost < score) {
      best = i;
      score = cost;
    }
    if (score < 0.03) break;
    for (const [dx, dz] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const x = p.x + dx * 0.25,
        z = p.z + dz * 0.25;
      const key =
        Math.round((x - start.x) * 4) + "," + Math.round((z - start.z) * 4);
      if (seen.has(key)) continue;
      seen.add(key);
      if (!canStand({ x, z }, items, inside)) continue;
      queue.push({ x, z });
      parents.push(i);
    }
  }
  const path: Spot[] = [];
  for (let i = best; i > 0; i = parents[i]) path.push(queue[i]);
  return path.reverse();
}
