import { removeRoom, type RoomRemoval } from "./removeRoom";
import { floorBoard, rearrange, type Shift } from "./floorBoard";
import { floorNumber, keepsake } from "./levels";
import { z } from "zod";
import type { Position } from "./description";
import { featureFor, placeFeatures, rooftop, sectionPlan } from "./homeFeatures";
import { isPassage, passageIn } from "./passage";
import type { Home } from "./home";
import { catalogue } from "../catalogue";
import {
  sceneObjectsSchema,
  type SceneObject,
  sceneObjectSchema,
} from "../contracts/scene";
import { models, roomMarkerSchema, type DemoItem, type NamedMarker } from "./markers";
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

type Addition = {id:string; label:string; side?:"left"|"right"|"back"; location?:Position; targetSection?:number};
export type Edit = RoomRemoval | SingleEdit | {type:"arrange"; start?:SingleEdit; edits: {section:number; upper:boolean; shift:Shift}[]};
type SingleEdit =
  | { type: "house"; home: Home; assets: Scene; positions?: Position[]; markers?: Addition[] }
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
export const sectionOf = (o: Layout[number]) => o.asset==="marker" ? o.section ?? 0 : 0;
export function sectionItems(layout:Layout, index:number) {
  return layout.filter(o=>o.asset==="floor" || sectionOf(o)===index);
}
export function fits(items:Layout) {
  const groups = new Map<number,Layout>();
  const floor = items.find(o=>o.asset==="floor");
  if(!floor)return !items.length;
  for(const item of items){
    if(item===floor)continue;
    const section=sectionOf(item);
    if(section>items.length)return false;
    const group=groups.get(section)??[floor];
    group.push(item);
    groups.set(section,group);
  }
  return [...groups.values()].every(fitsSection);
}
function fitsSection(items: Layout) {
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

export const layoutSchema = z.array(z.union([sceneObjectSchema, roomMarkerSchema])).refine(
  (items) => {
    const assets = items.filter((o) => o.asset !== "marker");
    return new Set(items.map(o => o.id)).size === items.length &&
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

// Fill one courtyard at a time. Check one new footprint against occupied
// cells, rather than revalidating the entire saved house for every point.
function appendMarkers(items:Layout, additions:Addition[]) {
  const floor=items.find(o=>o.asset==="floor");
  if(floor?.asset!=="floor")return null;
  const [w,,d]=floor.size;
  if(w<.8 || d<.8)return null;
  const result=[...items];
  const sections=new Map<number,Layout>();
  for(const item of items){
    if(item===floor) continue;
    const key=sectionOf(item);
    const group=sections.get(key)??[floor];
    group.push(item);
    sections.set(key,group);
  }
  const full = new Set<number>();
  const cursors = new Map<string,number>();
  const sites = new Map<number,number>();
  let nextFree=sections.size+1;
  for(const addition of additions){
    if(isPassage(addition.label) && passageIn(result)===addition.label) continue;
    const parsed=roomMarkerSchema.safeParse({asset:"marker", id:addition.id,label:addition.label,x:0,z:0,rotation:0,size:[.6,1,.6]});
    if(!parsed.success)return null;
    const marker=parsed.data;
    const feature=featureFor(marker.label);
    if (feature && rooftop(feature.kind) && result.some(o => {
      if (o.asset !== "marker") return false;
      const existing = featureFor(o.label);
      return existing?.kind === feature.kind || (existing?.kind === "clothesline" && feature.kind === "terrace");
    })) continue;
    if(feature?.upper && floor.home && !floor.home.upper)return null;
    const key=feature ? (feature.kind==="mango" || feature.kind==="well" ? feature.kind : feature.upper?"upper":"room") : "loose";
    const numbered=floorNumber(marker.label);
    const link=keepsake(marker.label);
    const cursor=key+":"+numbered+":"+(link?.room??"");
    const last=nextFree;
    let added=false;
    for(let section=addition.targetSection??cursors.get(cursor)??(numbered?1:0);section<=(addition.targetSection??last);section++){
      if(full.has(section))continue;
      const group=sections.get(section)??[floor];
      if(section && sections.has(section)){
        const head=group.find(o=>o.asset==="marker");
        if(!head || floorNumber(head.label)!==numbered)continue;
      }
      if(link){
        if(!floor.home) return null;
        const view=placeFeatures(sectionPlan(floor.home,section),[...group.filter(o=>o.asset==="marker"),marker]);
        const slot=view.inside.get(marker.id);
        if(!slot || slot.item.z < (slot.side==="back"?-6.2:-1.4))continue;
      }
      if(feature && floor.home){
        const current=group.filter(o=>o.asset==="marker");
        if((feature.kind==="mango" || feature.kind==="well") && current.some(m=>featureFor(m.label)?.kind===feature.kind))continue;
        if(placeFeatures(sectionPlan(floor.home,section),[...current,marker]).missing.length)continue;
      }
      const clear=(x:number,z:number)=>group.every(o=>{
        if(isOpening(o)){
          if(o.asset!=="door")return true;
          const half=o.size[0]/2;
          return Math.abs(o.x-x)>=(o.rotation===0?half:.8)+.3 || Math.abs(o.z-z)>=(o.rotation===0 ? .8:half)+.3;
        }
        if(!movable(o))return true;
        const [a,b]=bounds(o);
        return Math.abs(o.x-x)>=a+.3-1e-6 || Math.abs(o.z-z)>=b+.3-1e-6;
      });
      if(addition.location){
        const {x,z}=addition.location;
        marker.x = x==="left"? -.25*Math.round(w) : x==="right"? .25*Math.round(w) : 0;
        marker.z = z==="back"? -.25*Math.round(d) : z==="front"? .25*Math.round(d) : 0;
      }
      if(!clear(marker.x,marker.z)){
        const columns=Math.floor((w-.8)*4)+1;
        const rows=Math.floor((d-.8)*4)+1;
        let index=sites.get(section)??0;
        for(;index<rows*columns;index++){
          const x=Math.ceil((-w/2+.4)*4)/4+(index%columns)*.25;
          const z=Math.ceil((-d/2+.4)*4)/4+Math.floor(index/columns)*.25;
          if(x>w/2-.4 || z>d/2-.4 || !clear(x,z))continue;
          marker.x=x;marker.z=z;
          sites.set(section,index+1);
          break;
        }
        if(index===rows*columns){full.add(section);continue;}
      }
      cursors.set(cursor,section);
      if(section)marker.section=section;
      group.push(marker);sections.set(section,group);
      nextFree=Math.max(nextFree,section+1);
      result.push(marker);
      added=true;
      break;
    }
    if(!added)return null;
  }
  // Resolve requested directions after allocation, when each marker's
  // section and source wing are known. Never displace an occupied wing.
  let placed:Layout=result;
  for(const addition of additions){
    if(!addition.side)continue;
    const marker=result.find(m=>m.id===addition.id);
    const feature=featureFor(addition.label);
    if(marker?.asset!=="marker" || !feature)continue;
    const section=marker.section??0;
    const board=floorBoard(placed,section,feature.upper);
    const from=board?.rooms.find(r=>r.feature?.item.id===addition.id)?.side;
    if(from && !board?.rooms.find(r=>r.side===addition.side)?.occupied){
      placed=rearrange(placed,section,feature.upper,{type:"wing",from,to:addition.side})??placed;
    }
  }
  return layoutSchema.safeParse(placed).success?placed:null;
}

export function preview(items: Layout, edit: Edit): Layout | null {
  if(edit.type==="removeRoom"){
    let next=removeRoom(items,edit);
    if (next && edit.replacement) {
      const {id,label}=edit.replacement;
      if (items.some(o=>o.id===id)) return null;
      if (!next.some(o=>o.id===id))
        next=appendMarkers(next,[{id,label,side:edit.side,targetSection:edit.section}]);
      const slot=next && floorBoard(next,edit.section,edit.upper)?.rooms.find(r=>r.side===edit.side);
      if (slot?.feature?.item.id!==id) return null;
    }
    return next && layoutSchema.safeParse(next).success ? next : null;
  }
  if(edit.type==="arrange"){
    let result=edit.start?preview(items,edit.start):items;
    for(const {section,upper,shift} of edit.edits){
      if(!result)return null;
      result=shift.type==="loose" ? preview(result,{...shift,type:"move"}) : rearrange(result,section,upper,shift);
    }
    return result && layoutSchema.safeParse(result).success?result:null;
  }
  let objects = solids(items);
  const ports = items.filter(isOpening);
  const floor = objects.find((o) => o.asset === "floor");
  if (edit.type === "house") {
    // One proposal, one revision. Never reset an existing piece or opening.
    const base = preview(items, { type: "add", assets: edit.assets });
    if (!base && (!floor || propose(assetNames(objects), edit.assets).length > models(objects).length)) return null;
    const plan = (base ?? items).map(o => o.asset === "floor" ? { ...o, home: edit.home } : o);
    const arranged=arrange(plan,edit.positions??[]);
    if(!arranged)return null;
    // If a new standard room occupies a saved wing, move its old room
    // landmark into the next section while preserving its identity.
    const displaced=new Set<string>();
    const groups=new Map<number,NamedMarker[]>();
    for(const item of arranged){
      if(item.asset!=="marker")continue;
      const feature=featureFor(item.label);
      if(!feature)continue;
      if(feature.upper&&!edit.home.upper)return null;
      const index=sectionOf(item);
      const group=groups.get(index)??[];
      if(placeFeatures(sectionPlan(edit.home,index),[...group,item]).missing.length)displaced.add(item.id);
      else {group.push(item);groups.set(index,group);}
    }
    const move=arranged.filter((m):m is NamedMarker=>m.asset==="marker" && displaced.has(m.id));
    return appendMarkers(arranged.filter(m=>!displaced.has(m.id)),[...move,...(edit.markers??[])]);
  }
  if (edit.type === "marker") {
    return appendMarkers(floor ? items : place(["floor"]),[edit]);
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
