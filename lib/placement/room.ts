import { z } from "zod";
import type { Position } from "./description";
import { placeFeatures } from "./homeFeatures";
import type { Home } from "./home";
import { catalogue } from "../catalogue";
import {
  sceneObjectsSchema,
  type SceneObject,
  sceneObjectSchema,
} from "../contracts/scene";
import { markerLimit, models, roomMarkerSchema, type DemoItem } from "./markers";
import { place, assetNames } from "./demo";
import { propose, schema, type Scene } from "../scene";
import type { SceneSnapshot } from "../contracts/rooms";

export type Opening = Extract<SceneObject, { wallId: string }>;
export type Layout = (DemoItem | Opening)[];
export type Portal = "door" | "window" | "kitchen";
export const isOpening = (o: Layout[number]): o is Opening => "wallId" in o;
export const solids = (items: Layout) =>
  items.filter((o): o is DemoItem => !isOpening(o));
export const movable = (o: DemoItem) =>
  o.asset === "marker" || (o.asset !== "floor" && catalogue[o.asset].placement !== "boundary");
export const snap = (n: number) => Math.round(n * 4) / 4;
export const dimension = (n: number) =>
  Math.min(24, Math.max(4, Math.round(n * 2) / 2));
export const isKitchen = (o: Opening) =>
  o.asset === "door" && (o.kitchen === true || o.id.startsWith("kitchen-"));

export type Edit =
  | { type: "house"; home: Home; assets: Scene; positions?: Position[]; markers?: {id:string;label:string}[] }
  | { type: "marker"; id: string; label: string }
  | { type: "add"; assets: Scene }
  | { type: "resize"; width: number; depth: number }
  | { type: "opening"; wallId: string; kind: Portal | null }
  | { type: "move"; id: string; x: number; z: number; rotation: number };

function anchor(o: DemoItem, w: number, d: number): DemoItem {
  switch (o.asset) {
    case "floor":
      return { ...o, size: [w, o.size[1], d] };
    case "back":
      return { ...o, z: -d / 2, size: [w, 2, 0.16] };
    case "left":
    case "right":
      return {
        ...o,
        x: ((o.asset === "left" ? -1 : 1) * w) / 2,
        size: [0.16, 2, d],
      };
    default:
      return o;
  }
}

// The offset is measured from the wall start. A resized wall keeps its opening centred.
function opening(wall: DemoItem, kind: Portal): Opening {
  const back = wall.asset === "back";
  return {
    id: kind + "-" + wall.id,
    wallId: wall.id,
    asset: kind === "window" ? "window" : "door",
    x: wall.x,
    z: wall.z,
    rotation: back ? 0 : Math.PI / 2,
    offset: wall.size[back ? 0 : 2] / 2,
    size: kind === "window" ? [1.5, 0.85, 0.16] : [1.25, 1.8, 0.16],
  };
}
function bounds(o: DemoItem) {
  if (o.asset === "neem") return [0.23, 0.23];
  const c = Math.abs(Math.cos(o.rotation)),
    s = Math.abs(Math.sin(o.rotation));
  return [
    (c * o.size[0] + s * o.size[2]) / 2,
    (s * o.size[0] + c * o.size[2]) / 2,
  ];
}
export function fits(items: Layout) {
  const floor = items.find((o) => o.asset === "floor");
  if (!floor) return items.length === 0;
  const furniture = solids(items).filter(movable);
  return furniture.every((o, i) => {
    const [a, b] = bounds(o);
    if (
      Math.abs(o.x) + a > floor.size[0] / 2 - 0.1 ||
      Math.abs(o.z) + b > floor.size[2] / 2 - 0.1
    )
      return false;
    const hits = (x: number, z: number, w: number, d: number) =>
      Math.abs(o.x - x) < a + w - 1e-6 && Math.abs(o.z - z) < b + d - 1e-6;
    if (
      items.some(
        (p) =>
          isOpening(p) &&
          p.asset === "door" &&
          (p.rotation === 0
            ? hits(p.x, p.z, p.size[0] / 2, 0.8)
            : hits(p.x, p.z, 0.8, p.size[0] / 2)),
      )
    )
      return false;
    return !furniture.slice(0, i).some((other) => {
      const [w, d] = bounds(other);
      return hits(other.x, other.z, w, d);
    });
  });
}

export const layoutSchema = z.array(z.union([sceneObjectSchema, roomMarkerSchema])).max(18).refine(
  (items) => {
    const assets = items.filter((o) => o.asset !== "marker");
    return items.length - assets.length <= markerLimit &&
      new Set(items.map(o => o.id)).size === items.length &&
      sceneObjectsSchema.safeParse(assets).success && fits(items);
  },
);
export const pendingSchema = z.object({
  id: z.string().min(1).max(128),
  baseRevision: z.number().int().nonnegative(),
  objects: layoutSchema,
});
export const roomHistory = z.object({
  revision: z.number().int().nonnegative(),
  steps: layoutSchema.array().min(1).max(32),
  pending: pendingSchema.optional(),
});

// Keep the requested side, preferring the nearest safe quarter-metre spot.
// An impossible placement fails the preview instead of moving another object.
function arrange(layout: Layout, requests: Position[]): Layout | null {
  const floor = layout.find(o=>o.asset==="floor");
  if(!floor || !requests.length) return layout;
  const [width,,depth] = floor.size;
  const targets = new Map<string,Position>();
  for(const request of requests) {
    const item = layout.filter(o=>o.asset===request.asset)[(request.index??1)-1];
    if(item)targets.set(item.id,request);
  }
  const placed=layout.filter(o=>!targets.has(o.id));
  for(const item of layout.filter(o=>targets.has(o.id))){
    const {x,z}=targets.get(item.id)!;
    const tx=x?({left:-.32,middle:0,right:.32}[x]*width):item.x;
    const tz=z?({back:-.32,middle:0,front:.32}[z]*depth):item.z;
    let best:typeof item|undefined;
    let score=Infinity;
    for(let a=-width/2;a<=width/2;a+=.25)for(let b=-depth/2;b<=depth/2;b+=.25){
      if((x==="left"&&a>=0)||(x==="right"&&a<=0)||(z==="back"&&b>=0)||(z==="front"&&b<=0)) continue;
      const distance=(a-tx)**2+(b-tz)**2;
      if(distance>=score)continue;
      const candidate={...item,x:a,z:b};
      if(fits([...placed,candidate])){best=candidate;score=distance}
    }
    if(!best)return null;
    placed.push(best);
  }
  return layout.map(o=>placed.find(p=>p.id===o.id)!);
}

export function preview(items: Layout, edit: Edit): Layout | null {
  let objects = solids(items);
  const ports = items.filter(isOpening);
  const floor = objects.find((o) => o.asset === "floor");
  if (edit.type === "house") {
    // One proposal, one revision. Never reset an existing piece or opening.
    const base = preview(items, { type: "add", assets: edit.assets });
    if (!base && (!floor || propose(assetNames(objects), edit.assets).length > models(objects).length)) return null;
    const plan = (base ?? items).map(o => o.asset === "floor" ? { ...o, home: edit.home } : o);
    let arranged=arrange(plan,edit.positions??[]);
    for(const marker of edit.markers??[]){
      if(!arranged)return null;
      arranged=preview(arranged,{type:"marker",...marker});
    }
    if (arranged) {
      const markers = arranged.filter(o => o.asset === "marker");
      if (placeFeatures(edit.home, markers).missing.length) return null;
    }
    const parsed = layoutSchema.safeParse(arranged);
    return parsed.success ? parsed.data : null;
  }
  if (edit.type === "marker") {
    const base = floor ? items : place(["floor"]);
    const marker = roomMarkerSchema.safeParse({
      asset: "marker", id: edit.id, label: edit.label, x: 0, z: 0, rotation: 0, size: [0.6, 1, 0.6],
    });
    if (!marker.success || base.length >= 18 ||
        base.filter(o => o.asset === "marker").length >= markerLimit) return null;
    // Prefer the centre, then search the same quarter-metre grid as furniture.
    const candidate = [...base, marker.data];
    if (!fits(candidate)) {
      const [w, , d] = (floor ?? base[0]).size;
      outer: for (let z = -d / 2; z <= d / 2; z += 0.25) {
        for (let x = -w / 2; x <= w / 2; x += 0.25) {
          marker.data.x = snap(x);
          marker.data.z = snap(z);
          if (fits(candidate)) break outer;
        }
      }
    }
    return layoutSchema.safeParse(candidate).success ? candidate : null;
  }
  if (!floor && edit.type !== "add") return null;
  let w = floor?.size[0] ?? 8,
    d = floor?.size[2] ?? 6;
  if (edit.type === "add") {
    const names = propose(assetNames(objects), ["floor", ...edit.assets]);
    const count = models(objects).length;
    if (names.length === count) return null;
    // Keep existing pieces in place. Search the resized floor only when
    // a new item's default spot is unavailable.
    const placed = [...objects];
    // Only place the appended assets. Persisted IDs need not match demo IDs.
    for (const item of place(names, objects).slice(count)) {
      const candidate = anchor({ ...item, x: snap(item.x), z: snap(item.z) }, w, d);
      if (movable(candidate)) {
        const layout = [...placed, ...ports, candidate];
        if (!fits(layout)) {
          let found = false;
          for (let z = -d / 2; z <= d / 2 && !found; z += 0.25) {
            for (let x = -w / 2; x <= w / 2; x += 0.25) {
              candidate.x = x;
              candidate.z = z;
              if (fits(layout)) {
                found = true;
                break;
              }
            }
          }
          if (!found) return null;
        }
      }
      placed.push(candidate);
    }
    objects = placed;
  } else if (edit.type === "resize") {
    w = dimension(edit.width);
    d = dimension(edit.depth);
  } else if (edit.type === "move") {
    const target = objects.find((o) => o.id === edit.id);
    if (!target || !movable(target)) return null;
    objects = objects.map((o) =>
      o === target
        ? {
            ...o,
            x: snap(edit.x),
            z: snap(edit.z),
            rotation: edit.rotation % (2 * Math.PI),
          }
        : o,
    );
  } else if (
    !objects.some(
      (o) =>
        o.id === edit.wallId && o.asset !== "marker" && catalogue[o.asset].placement === "boundary",
    )
  )
    return null;
  const result: Layout = objects.map((o) => anchor(o, w, d));
  for (const wall of solids(result)) {
    if (wall.asset === "marker" || catalogue[wall.asset].placement !== "boundary") continue;
    const existing = ports.find((p) => p.wallId === wall.id);
    const kind =
      edit.type === "opening" && edit.wallId === wall.id
        ? edit.kind
        : existing && (isKitchen(existing) ? "kitchen" : existing.asset);
    if (!kind) continue;
    const previous = existing && (isKitchen(existing) ? "kitchen" : existing.asset);
    if (existing && previous === kind) {
      // A move elsewhere must never replace a server ID or recenter an opening.
      result.push(edit.type === "resize"
        ? { ...existing, x: wall.x, z: wall.z, offset: wall.size[wall.asset === "back" ? 0 : 2] / 2 }
        : existing);
    } else result.push(opening(wall, kind));
  }
  return layoutSchema.safeParse(result).success ? result : null;
}

// The current live client synthesises coordinates for legacy asset-name arrays.
// Place those names as in the original studio, retaining the room's own IDs.
export function readLegacy(snapshot: SceneSnapshot): Layout {
  const names = schema.parse(snapshot.objects.map((o) => o.asset));
  return place(names).map((o, i) => ({ ...o, id: snapshot.objects[i].id }));
}
