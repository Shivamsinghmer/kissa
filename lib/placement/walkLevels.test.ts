import { test, expect } from "vitest";
import { emptyHome } from "./guidedHome";
import { begin, interviewEdit, multiStoreyDescription, localCallPlan } from "./interview";
import { preview, solids } from "./room";
import { floorRooms, walkLevels } from "./walkLevels";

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
