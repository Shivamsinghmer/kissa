import { destination, displayLevel, type Level } from "./arrangement";
import { centers, type Home } from "./home";
import { floorNumber, floorPrefix, keepsake } from "./levels";
import type { DemoItem, NamedMarker } from "./markers";

type Wing = keyof NonNullable<Home["upper"]>;
export const extraRooms = {
  bedroom: ["Bedroom", "शयनकक्ष"],
  living: ["Sitting room", "बैठक"],
  kitchen: ["Kitchen", "रसोई"],
};
type Kind = keyof typeof names | keyof typeof extraRooms;
export type Feature = { kind: Kind; upper: boolean; side?: Wing };
const names = {
  dining: ["Dining room", "भोजन कक्ष"],
  toilet: ["Toilet", "शौचालय"],
  study: ["Study", "पढ़ाई का कमरा"],
  puja: ["Puja room", "पूजा घर"],
  laundry: ["Wash area", "कपड़े धोने की जगह"],
  bathroom: ["Bathroom", "स्नानघर"],
  storeroom: ["Storeroom", "भंडार कक्ष"],
  terrace: ["Roof terrace", "छत"],
  clothesline: ["Rooftop clothesline", "छत पर कपड़े की तार"],
  mango: ["Mango tree", "आम का पेड़"],
  well: ["Water well", "कुआँ"],
};

export const rooftop = (kind?: Kind) => kind === "terrace" || kind === "clothesline";
export const featureKinds = Object.keys(names) as Kind[];
export type PlacedFeature = Feature & { item: NamedMarker };

const labels = { ...names, ...extraRooms };
export function featureName(feature: Feature, hi: boolean) {
  const prefix = feature.upper ? (hi ? "ऊपर · " : "Upstairs · ") : "";
  return prefix + labels[feature.kind][hi ? 1 : 0];
}

// The shared editor supports named landmarks with stable memory IDs. Only
// these exact built-in names have a special model in a guided home.
const features = new Map<string, Feature>();
for (const kind of Object.keys(labels) as Kind[]) {
  for (const upper of rooftop(kind) || kind === "mango" || kind === "well"
    ? [false]
    : [false, true]) {
    for (const hi of [false, true]) {
      const feature = { kind, upper };
      features.set(featureName(feature, hi).normalize(), feature);
    }
  }
}
export const featureFor = (label: string) => features.get(label.slice(floorPrefix(floorNumber(label)).length).normalize());

export function sectionPlan(home: Home, section: number): Home {
  if (!section) return home;
  const blank = { left: "none", back: "none", right: "none" } as const;
  return {
    setting: home.setting,
    finish: home.finish,
    ...blank,
    ...(home.upper ? { upper: { ...blank } } : {}),
  };
}

export function placeFeatures(home: Home, markers: NamedMarker[], ground?:Level, upperLevel?:Level) {
  // Occupancy for walls and navigation only. Never serialize this copy or
  // use it to generate furniture or create additional memory IDs.
  const shell: Home = {
    ...home,
    ...(home.upper ? { upper: { ...home.upper } } : {}),
  };
  const placed = new Map<string, PlacedFeature>();
  const missing: string[] = [];
  for (const marker of markers) {
    const feature = featureFor(marker.label);
    if (!feature) continue;
    if (rooftop(feature.kind)) {
      const visit = {width: 5.7, depth: 1, height: 1.25, distance: 2.7};
      const item = { ...marker, x: 0, z: 0, rotation: 0, visit };
      placed.set(marker.id, { ...feature, item });
      continue;
    }
    // The walk uses the full model footprint and a reachable camera stop.
    // The original marker and its saved dimensions remain untouched.
    const visit =
      feature.kind === "well"
        ? { width: 2.28, depth: 2.28, height: 1.26, distance: 3.3 }
        : feature.kind === "mango"
          ? { width: 0.82, depth: 0.82, height: 1.85, distance: 3.9 }
          : {
              width: 3.15,
              depth: feature.kind === "dining" ? 2.3 : 1.65,
              height: 1.05,
              distance: 2.65,
            };
    const item = { ...marker, rotation: 0, visit };
    if (feature.kind === "mango" || feature.kind === "well") {
      item.x = feature.kind === "well" ? 5.2 : -6;
      item.z = feature.kind === "well" ? 5.95 : 4.9;
      placed.set(item.id, { ...feature, item });
      continue;
    }
    const level = feature.upper ? shell.upper : shell;
    const side =
      level &&
      (["left", "right", "back"] as const).find((w) => level[w] === "none");
    if (!level || !side) {
      missing.push(marker.label);
      continue;
    }
    level[side] = "living";
    const target=destination(feature.upper ? upperLevel : ground,side);
    const [x, z] = centers[target];
    item.x = x;
    item.z = z - (target === "back" ? 1 : feature.kind === "dining" ? 1.55 : 2);
    placed.set(item.id, { ...feature, item, side: target });
  }
  const all = Array.from(placed.values());
  const roof = all.find(entry => entry.kind === "clothesline") ?? all.find(entry => entry.kind === "terrace");
  function onLevel(upper: boolean) {
    return all.filter((entry) => !rooftop(entry.kind) && entry.upper === upper);
  }
  // Resolve keepsakes against the displayed wing, including after room swaps.
  // Keep identity and storage geometry independent of the model's position.
  const inside = new Map<string,{upper:boolean; item:NamedMarker; side:Wing}>();
  const counts = new Map<string,number>();
  for(const item of markers) {
    const link=keepsake(item.label);
    if(!link)continue;
    const upper=link.level===2;
    const level=upper ? home.upper : home;
    const kind=featureFor(link.room)?.kind;
    if(!level || !kind)continue;
    // Add a room appends a marker. Never let a new duplicate displace
    // a keepsake from the original furnished wing or the oldest marker.
    const arrangement = upper ? upperLevel : ground;
    const side = link.origin
      ? (["left","right","back"] as const)
        .filter(w => w === link.origin)
        .map(w => destination(arrangement, w))
        .find(w => (onLevel(upper).find(f => f.side === w)?.kind ?? displayLevel(level, arrangement)[w]) === kind)
      : (["left","right","back"] as const)
      .map(w=>level[w]===kind ? destination(upper?upperLevel:ground,w):undefined).find(Boolean)
      ?? onLevel(upper).find(f=>f.kind===kind)?.side;
    if(!side)continue;
    const key=side+upper;
    const n=counts.get(key)??0;
    counts.set(key,n+1);
    const [cx,cz]=centers[side];
    inside.set(item.id,{upper,side,item:{...item,x:cx+(n%3-1)*.76,z:cz+.72-Math.floor(n/3)*.76,label:link.name}});
  }
  function project(scene: DemoItem[], upper: boolean) {
    return [
      ...scene.filter((item) => !placed.has(item.id) && !inside.has(item.id)),
      ...Array.from(inside.values()).filter(v=>v.upper===upper).map(v=>v.item),
      ...onLevel(upper).map((entry) => entry.item),
    ];
  }
  function display(plan:Home) {
    const copy=displayLevel(plan,ground);
    if(plan.upper) copy.upper=displayLevel(plan.upper,upperLevel);
    return copy;
  }
  return { roof, shell:display(shell), display:display(home), placed, inside, onLevel, project, missing };
}
