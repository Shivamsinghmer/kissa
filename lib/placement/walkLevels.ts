import { levelKey } from "./arrangement";
import { type Home, landing, foot, wings } from "./home";
import { featureFor, featureName, placeFeatures, sectionPlan, rooftop } from "./homeFeatures";
import { floorNumber, keepsake } from "./levels";
import type { DemoItem, NamedMarker } from "./markers";
import { isPassage } from "./passage";

// A storage section is a group of rooms, not a storey. Floor 3+ markers
// still use the lower slots of their own section for positions and IDs.
export function walkLevels(scene: DemoItem[], home: Home, guided = true) {
  const base = scene.find(item => item.asset === "floor");
  const positions = base?.asset === "floor" ? base.arrangement : undefined;
  const sections = new Map<number, NamedMarker[]>([[0, []]]);
  for (const item of scene) {
    if (!guided || item.asset !== "marker") continue;
    const id = item.section ?? 0;
    if (!sections.has(id)) sections.set(id, []);
    sections.get(id)!.push(item);
  }
  const pages = [...sections].sort(([a],[b])=>a-b).map(([section,markers])=>{
    const number = section ? floorNumber(markers[0]?.label ?? "") : 0;
    const plan = sectionPlan(home,section);
    if (number) delete plan.upper;
    const lower = positions?.[levelKey(section,false)];
    const higher = positions?.[levelKey(section,true)];
    const features = placeFeatures(plan,markers,lower,higher);
    return {section, markers, number, plan, lower, higher, features};
  });
  const roofPage = pages.find(p=>p.features.roof?.kind==="clothesline") ?? pages.find(p=>p.features.roof);
  const groups = new Map<number,typeof pages>();
  function add(n:number,page:typeof pages[number]) {
    if(!groups.has(n)) groups.set(n,[]);
    groups.get(n)!.push(page);
  }
  for(const page of pages) {
    if (page.number) {add(page.number,page); continue;}
    if (!page.section || page.markers.some(m=>{
      const f=featureFor(m.label);
      return !f ? keepsake(m.label)?.level!==2 : !f.upper && !rooftop(f.kind);
    })) add(1,page);
    if (home.upper && (!page.section || page.markers.some(m=>featureFor(m.label)?.upper || keepsake(m.label)?.level===2))) add(2,page);
  }
  const levels = [...groups].sort(([a],[b])=>a-b).map(([number,pages])=>({number,pages}));
  const height = levels.at(-1)!.number;
  // Older saves can skip a floor number. A vacant landing must never
  // inherit ground-floor furniture or its memory targets.
  const empty = sectionPlan(home,-1);
  const vacant = {section:-1,markers:[],number:0,plan:empty,lower:undefined,higher:undefined,features:placeFeatures(empty,[])};
  return {pages,levels,height,roofPage,roof:roofPage?.features.roof,vacant};
}

export type WalkPage = ReturnType<typeof walkLevels>["pages"][number];
// Show actual room names. Only repeated names need an ordinal.
export function floorRooms(pages:WalkPage[], level:number, hi:boolean) {
  const upper = level===2;
  const rooms = pages.flatMap(page=>{
    const home = upper ? page.features.display.upper : page.features.display;
    const list: { section:number; name:string; side?:typeof wings[number] }[] = [];
    for(const side of wings){
      const kind=page.features.onLevel(upper).find(f=>f.side===side)?.kind ?? home?.[side];
      if(kind && kind!=="none") list.push({section:page.section,side,name:featureName({kind,upper:false},hi)});
    }
    if (!list.length) {
      const item = page.markers.find(({label})=>{
        const feature = featureFor(label);
        if (isPassage(label) || rooftop(feature?.kind)) return false;
        return (floorNumber(label) || keepsake(label)?.level || (feature?.upper ? 2 : 1)) === level;
      });
      list.push({section:page.section,name:item?.label ?? (level===1 ? (hi?"आँगन":"Courtyard") : (hi?"खाली जगह":"Open space"))});
    }
    return list;
  });
  const totals = new Map<string,number>(), seen = new Map<string,number>();
  for(const {name} of rooms) totals.set(name,(totals.get(name)??0)+1);
  return rooms.map(room=>{
    const n=(seen.get(room.name)??0)+1;
    seen.set(room.name,n);
    return {...room,name:totals.get(room.name)===1 ? room.name : room.name+" "+n};
  });
}

// Each pair of flights returns to the same gallery on the right.
export const stairPoint = (index:number) => index===0 ? foot : landing;
export const turnX=6.85, outerZ=5.1;
export function stairRoute(from:number,to:number) {
  if(!from || !to) return [stairPoint(to)];
  const turns=[{x:turnX,z:landing.z},{x:turnX,z:outerZ},{x:landing.x,z:outerZ}];
  return [...(from<to ? turns : turns.reverse()), landing];
}
export function flightHeight(x:number,remaining:number,ascending:boolean) {
  // The return path shares the start coordinates, one storey higher.
  // Use the four route segments, including the flat intermediate landing.
  if (ascending && remaining === 1) return 1;
  if (!ascending && remaining === 4) return 1;
  if (remaining === (ascending ? 3 : 2)) return .5;
  const t = Math.max(0,Math.min(1,(x-3.88)/2.45));
  return remaining === (ascending ? 4 : 1) ? t*.5 : 1-t*.5;
}
