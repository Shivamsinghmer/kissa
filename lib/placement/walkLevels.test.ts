import { test, expect } from "vitest";
import { emptyHome } from "./guidedHome";
import { begin, interviewEdit, multiStoreyDescription, localCallPlan } from "./interview";
import { preview, solids } from "./room";
import { flightHeight, floorRooms, stairPoint, stairRoute, walkLevels } from "./walkLevels";

test("upper stairs stay continuous in both directions, including the return landing",()=>{
  for(const [from,to] of [[1,2],[2,1]]){
    let pos = stairPoint(from);
    const route = stairRoute(from,to);
    let prev = from-1;
    route.forEach((next,i)=>{
      for(let j=0;j<=100;j++){
        const h=flightHeight(pos.x+(next.x-pos.x)*j/100,route.length-i,from<to);
        expect(Math.abs(h-prev)).toBeLessThan(.01);
        expect((h-prev)*(to-from)).toBeGreaterThanOrEqual(0);
        prev=h;
      }
      pos=next;
    });
    expect(prev).toBe(to-1);
  }
});

test("a ground-floor bathroom never labels a vacant upper landing",()=>{
  const edit=interviewEdit({...begin,floors:2,answers:{1:"bathroom"}},"en");
  const building=walkLevels(solids(preview([],edit)!),edit.home);
  expect(floorRooms(building.levels[0].pages,1,false)[0].name).toBe("Bathroom");
  expect(floorRooms(building.levels[1].pages,2,false)[0].name).toBe("Open space");
});

test("an outdoor pump stays outside a multi-room three-storey house",()=>{
  const edit=multiStoreyDescription("Three floors. Ground floor kitchen on the left and bedroom on the right. Outside a hand pump on the right.","en",emptyHome)!;
  expect(edit.assets).toContain("pump");
  expect(edit.positions).toContainEqual(expect.objectContaining({asset:"pump",x:"right"}));
  expect(preview([],edit)).toBeTruthy();
});

test("a fifth floor and the clothesline survive a round trip with skipped floors",()=>{
  const edit = multiStoreyDescription("Five-storey house. Ground floor kitchen. Floor 3 study. Floor 5 dining room. Rooftop clothesline.","en",emptyHome)!;
  const saved=JSON.parse(JSON.stringify(preview([],edit)));
  const building=walkLevels(solids(saved),edit.home);
  expect(building.height).toBe(5);
  expect(building.levels.map(l=>l.number)).toEqual([1,2,3,4,5]);
  expect(floorRooms(building.levels[2].pages,3,false)[0].name).toBe("Study");
  expect(floorRooms(building.levels[4].pages,5,false)[0].name).toBe("Dining room");
  expect(building.roof?.kind).toBe("clothesline");
});

test("more saved bedrooms on one floor never create imaginary storeys",()=>{
  const edit=interviewEdit({...begin, floors:2,answers:{1:"kitchen",2:"6 bedrooms"}},"en");
  const scene=solids(preview([],edit)!);
  const building=walkLevels(scene,edit.home);
  expect(building.height).toBe(2);
  expect(building.levels[0].pages).toHaveLength(1);
  expect(floorRooms(building.levels[1].pages,2,false).map(r=>r.name)).toEqual(
    Array.from({length:6},(_,i)=>"Bedroom "+(i+1)));
  expect(building.roof).toBeUndefined();
});

test("the interview preserves the height when only ground floor rooms were described",()=>{
  expect(localCallPlan([{question:"",answer:"Five storeys. A kitchen."}],"en").floors).toBe(5);
  const edit=interviewEdit({...begin, floors:5,answers:{1:"kitchen"}},"en");
  const building=walkLevels(solids(preview([],edit)!),edit.home);
  expect(building.height).toBe(5);
  expect(building.pages.flatMap(p=>p.features.onLevel(false))).toEqual([]);
});
