import { expect, test } from "vitest";
import {
  advance,
  deletionRequest,
  removalOptions,
  begin,
  familyChange,
  interviewEdit,
  localCallPlan,
  reconcileCallPlan,
  spokenEdit,
  splitStory,
  suggestFamilyChange,
  suggestPrompt,
  type Interview,
} from "./interview";
import { preview, sectionOf } from "./room";
import { floorBoard } from "./floorBoard";
import { placeFeatures, sectionPlan } from "./homeFeatures";
import { parseTurn, type Turn } from "./guideTurn";
import { emptyHome } from "./guidedHome";
test("an entry hall leads to a clear space between a kitchen and bathroom", async () => {
  const text =
    "As we go inside our entrance, there is a huge rectangular shape hall. And as we go in it, there is a empty space from where the right side, there is a kitchen and in the left of that empty space there is a bathroom.";
  const initial = home(answer("village", "3", "1", ""));
  const proposal = await suggestPrompt(
    initial,
    text,
    "en",
    1,
    async () => undefined,
  );
  const interviewed = home(answer("village", "3", "1", text));
  for (const layout of [interviewed.objects, proposal!.change.draft!.objects]) {
    const board = floorBoard(layout, 0, false)!;
    expect(board.rooms.find((r) => r.side === "right")?.kind).toBe("kitchen");
    expect(board.rooms.find((r) => r.side === "left")?.feature?.kind).toBe(
      "bathroom",
    );
    expect(board.rooms.find((r) => r.side === "back")?.occupied).toBe(false);
    expect(
      layout.filter(
        (o) => o.asset === "marker" && o.label === "Entrance hall · Open space",
      ),
    ).toHaveLength(1);
  }
  expect(proposal?.story).toBe("");
});
test("courtyard memories preserve the narration and reuse existing objects across previews", async () => {
  const original = home(answer("village", "4", "1", "kitchen", "left"));
  const offline = async () => {
    throw new Error("unexpected model call");
  };
  expect(
    await suggestPrompt(
      original,
      "Add cricket to the ground floor courtyard and gilli danda to the upper floor",
      "en",
      1,
      offline,
    ),
  ).toBeUndefined();
  const cricket = "In the courtyard we play cricket every time in the evening.";
  const first = await suggestPrompt(original, cricket, "en", 2, offline);
  expect(first?.story).toBe(cricket);
  expect(first?.change.added).toEqual(["Cricket bat"]);
  const room = { ...original, objects: first!.change.draft!.objects };
  const bat = room.objects[first!.targets[0].index];
  const both =
    "Every evening in the courtyard, we used to play cricket and Gilli Danda.";
  const second = await suggestPrompt(room, both, "en", 1, offline);
  expect(second?.story).toBe(both);
  expect(second?.targets[0].targetId).toBe(bat.id);
  expect(second?.change.added).toEqual(["Gilli danda"]);
  const saved = { ...room, objects: second!.change.draft!.objects };
  const again = await suggestPrompt(
    saved,
    "हम हर शाम आँगन में क्रिकेट और गिल्ली-डंडा खेलते थे।",
    "hi",
    1,
    offline,
  );
  expect(again?.change.draft).toBeNull();
  expect(again?.targets.map((t) => t.label)).toEqual([
    "Cricket bat",
    "Gilli danda",
  ]);
  expect(
    await suggestPrompt(
      saved,
      "Do not add cricket or gilli danda",
      "en",
      1,
      offline,
    ),
  ).toBeUndefined();
  expect(
    await suggestPrompt(
      saved,
      "Move cricket bat to courtyard",
      "en",
      1,
      offline,
    ),
  ).toBeUndefined();
  expect(
    (
      await suggestPrompt(
        original,
        "Add cricket and gilli danda to the courtyard",
        "en",
        1,
        offline,
      )
    )?.story,
  ).toBe("");
});
test("a named story keeps just the note and only targets the named object", async () => {
  const room = home(answer("village", "4", "1", "kitchen", "left"));
  const offline = async () => {
    throw new Error("unexpected model call");
  };
  const first = await suggestPrompt(
    room,
    "Add a cricket bat in the courtyard",
    "en",
    1,
    offline,
  );
  const saved = { ...room, objects: first!.change.draft!.objects };
  const story = "We played gilli danda while we waited for Nana.";
  const request = "Add a story to the cricket bat: " + story;
  const proposal = await suggestPrompt(saved, request, "en", 1, offline);
  expect(proposal?.story).toBe(story);
  expect(proposal?.change.draft).toBeNull();
  expect(proposal?.targets).toHaveLength(1);
  expect(proposal?.targets[0].targetId).toBe(
    saved.objects[first!.targets[0].index].id,
  );
});
test("an explicit second-floor puja addition is reviewable without paid extraction", async () => {
  const original = home(
    answer(
      "village",
      "4",
      "2",
      "kitchen, hall, bedroom",
      "storeroom, bathroom",
    ),
  );
  let calls = 0;
  const offline = async () => {
    calls++;
    throw Error("unreachable");
  };
  const proposal = await suggestFamilyChange(
    original,
    "In the 2nd floor, add Pooja room also.",
    "en",
    1,
    offline,
  );
  expect(calls).toBe(0);
  expect(proposal?.change.added).toEqual(["Upstairs · Puja room"]);
  expect(proposal?.story).toBe("");
  const kinds = (items: typeof original.objects) =>
    floorBoard(items, 0, true)!
      .rooms.filter((r) => r.occupied)
      .map((r) => r.feature?.kind ?? r.kind);
  expect(kinds(original.objects)).toEqual(
    expect.arrayContaining(["storeroom", "bathroom"]),
  );
  expect(kinds(original.objects)).not.toContain("puja");
  expect(kinds(proposal!.change.draft!.objects)).toEqual(
    expect.arrayContaining(["storeroom", "bathroom", "puja"]),
  );
  expect(
    (await suggestFamilyChange(original, "Add a mandir", "en", 2, offline))
      ?.change.level,
  ).toBe(2);
  expect(
    (
      await suggestFamilyChange(
        original,
        "A prayer room upstairs",
        "en",
        1,
        offline,
      )
    )?.change.level,
  ).toBe(2);
  expect(calls).toBe(1);
  expect(
    await suggestFamilyChange(
      original,
      "Do not add a puja room",
      "en",
      1,
      offline,
    ),
  ).toBeUndefined();
  expect(
    await suggestFamilyChange(
      original,
      "Add a mandir upstairs and a study downstairs",
      "en",
      1,
      offline,
    ),
  ).toBeUndefined();
  await expect(
    suggestFamilyChange(
      original,
      "A prayer room upstairs",
      "en",
      1,
      async () => {
        throw new DOMException("Denied", "NotAllowedError");
      },
    ),
  ).rejects.toMatchObject({ name: "NotAllowedError" });
});
test("room contents stay in the original bedroom when a second one is added", () => {
  const draft = interviewEdit(
    answer("village", "4", "1", "bedroom with a kite on the left"),
    "en",
  );
  draft.markers!.push({ id: crypto.randomUUID(), label: "Bedroom" });
  const board = floorBoard(preview([], draft)!, 0, false)!;
  expect(
    board.rooms.filter((r) => (r.feature?.kind ?? r.kind) === "bedroom"),
  ).toHaveLength(2);
  expect([...board.inside.values()][0]?.side).toBe("left");
});
test("a kitchen can hold a radio while a hall already has one", () => {
  const rooms = answer(
    "village",
    "4",
    "1",
    "kitchen on the left with a radio, hall on the right",
  );
  expect(interviewEdit(rooms, "en").markers?.map((m) => m.label)).toContain(
    "Ground · Kitchen · Radio",
  );
  const target = familyChange(home(rooms), "radio in the hall", "en");
  expect(target?.draft).toBeNull();
  expect(target?.targetId).toContain("right");
});
test("furniture memories require an unambiguous confirmed target", () => {
  const initial = home(
    answer("village", "4", "2", "bedroom on the right", "bedroom on the left"),
  );
  expect(familyChange(initial, "the wardrobe", "en")).toBeUndefined();
  const found = familyChange(initial, "upper floor wardrobe", "en");
  expect(found?.targetId).toEqual("floor1-upper-left-bedroom-wardrobe");
  expect(found?.draft).toBeNull();
});

function answer(...choices: string[]) {
  return choices.reduce((step, value) => advance(step, value, "en")!, begin);
}
test("a named keepsake in a single-room answer stays in that room", () => {
  const initial = home(
    answer("city", "4", "3", "", "", "storeroom with a kite", "right"),
  );
  expect(floorBoard(initial.objects, 1, false)?.inside.size).toBe(1);
  expect(
    [...floorBoard(initial.objects, 1, false)!.inside.values()][0],
  ).toMatchObject({ side: "right", item: { label: "Kite" } });
});
function home(state: Interview) {
  return {
    revision: 1,
    canUndo: true,
    objects: preview([], interviewEdit(state, "en"))!,
  };
}
test("one question at a time, an optional direction and no invented rooms", () => {
  expect(answer("city", "four", "1", "kitchen").topic).toBe("direction");
  const s = answer("city", "four", "1", "kitchen", "right");
  expect(s.topic).toBe("outside");
  expect(s.people).toBe(4);
  expect(interviewEdit(s, "en").home).toEqual({
    ...emptyHome,
    setting: "city",
    right: "kitchen",
  });
  expect(advance(s, "a vague thing", "en")).toBeUndefined();
  expect(advance(s, "", "en")?.topic).toBe("done");
  expect(answer("village", "", "2", "hall, kitchen", "").topic).toBe("outside");
  expect(
    advance(answer("city", "3", "2"), "hall", "en", "continue")?.level,
  ).toBe(2);
  expect(
    advance(answer("city", "3", "2"), "hall", "en", "direction")?.topic,
  ).toBe("direction");
});
test("third-floor keepsake is projected in the correct room after a swap and round trip", () => {
  const initial = home(
    answer(
      "village",
      "6",
      "3",
      "kitchen on the left",
      "storeroom on the right",
      "storeroom on the left",
    ),
  );
  const change = familyChange(
    initial,
    "a kite in the third floor storeroom",
    "en",
  )!;
  expect(change.added).toEqual(["Floor 3 · Storeroom · Kite"]);
  const layout = JSON.parse(JSON.stringify(change.draft!.objects));
  const key = layout[change.index].id;
  expect(change.section).toBeGreaterThan(0);
  expect(floorBoard(layout, 0, true)?.inside.size).toBe(0);
  const board = floorBoard(layout, change.section, false)!;
  expect(board.inside.get(key)?.side).toBe("left");
  const swapped = preview(layout, {
    type: "arrange",
    edits: [
      {
        upper: false,
        section: change.section,
        shift: { type: "wing", from: "left", to: "right" },
      },
    ],
  })!;
  const after = floorBoard(swapped, change.section, false)!;
  expect(after.inside.get(key)?.side).toBe("right");
  const markers = swapped
    .filter((o) => o.asset === "marker")
    .filter((m) => sectionOf(m) === change.section);
  const view = placeFeatures(
    sectionPlan(after.base.home!, change.section),
    markers,
    after.level,
  );
  expect(
    view.project(markers, false).filter((m) => m.id === key),
  ).toMatchObject([{ label: "Kite", x: 5.24 }]);
  const same = familyChange(
    { ...initial, objects: swapped },
    "kite in third floor storeroom",
    "en",
  )!;
  expect(same.draft).toBeNull();
  expect(swapped[same.index].id).toEqual(key);
  expect(
    familyChange(initial, "a kite in the storeroom", "en"),
  ).toBeUndefined();
});
test("family changes support a missing storeroom, Hindi, and a verbatim story", () => {
  const initial = home(answer("village", "3", "1", "hall", "right"));
  const { command, story } = splitStory(
    "तीसरी मंज़िल के स्टोर रूम में पतंग रखो क्योंकि हम रोज़ दोपहर को उड़ाते थे।",
  );
  expect(story).toBe("हम रोज़ दोपहर को उड़ाते थे।");
  const added = familyChange(initial, command, "hi")!;
  expect(added.added).toEqual([
    "Floor 3 · Storeroom",
    "Floor 3 · Storeroom · Kite",
  ]);
  expect(initial.objects).toHaveLength(1);
  expect(familyChange(initial, "remove the kite", "en")).toBeUndefined();
  expect(familyChange(initial, "a football and a kite", "en")).toBeUndefined();
  const upstairs = familyChange(
    initial,
    "kite in the upper floor bedroom",
    "en",
  )!;
  expect(floorBoard(upstairs.draft!.objects, 0, true)?.inside.size).toBe(1);
  const sitting = familyChange(initial, "kite in the hall", "en")!;
  expect(floorBoard(sitting.draft!.objects, 0, false)?.inside.size).toBe(1);
});
test("a model cannot invent a story or attach extra actions", () => {
  const turn: Turn = {
    topic: "change",
    level: 1,
    setting: "city",
    answer: "Add a kite because we flew it.",
    language: "en",
    consent: true,
  };
  const data = {
    command: "kite",
    next: "done",
    question: "",
    story: "we flew it.",
  };
  expect(parseTurn(turn, data)).toEqual(data);
  expect(() => parseTurn(turn, { ...data, story: "we sold it." })).toThrow();
  expect(() => parseTurn(turn, { ...data, approve: true })).toThrow();
});

test.each(["As we go light to it, there is a kitchen and a bathroom.",
  "To the right there is a kitchen and a bathroom.", "दाईं ओर किचन और बाथरूम है।"])(
  "a follow-up after an open space redraws both rooms (%s)", answer => {
    const previous = {
      ...localCallPlan([{answer:"open space",question:"Ground floor?"}],"en"),
      floors:3, people:6, setting:"city" as const,
    };
    const turns = [{answer, question:"Where was the bedroom?"}];
    for(const response of [previous, undefined, {...previous,levels:[{level:1,rooms:"kitchen"}]}]){
      const next = reconcileCallPlan(previous,turns,"en",response)!;
      expect(next).toMatchObject({people:6,floors:3,setting:"city",focus:1});
      const edit = spokenEdit(next)!;
      expect(edit.markers?.some(m=>m.label==="Open space")).toBe(true);
      const board = floorBoard(preview([],edit)!,0,false)!;
      expect(board.rooms.filter(r=>r.occupied).map(r=>r.feature?.kind ?? r.kind).sort())
        .toEqual(["bathroom","kitchen"]);
    }
  },
);
test("a direction stays with its room across a comma after an open space", () => {
  for (const answer of [
    "open space, kitchen on the left, bathroom at the back, bedroom on the right",
    "open space, on the left, a kitchen, bathroom at the back and a bedroom on the right",
  ]) {
    const plan = localCallPlan([{question:"Ground floor?",answer}],"en");
    const board = floorBoard(preview([],spokenEdit(plan)!)!,0,false)!;
    expect(Object.fromEntries(board.rooms.map(r=>[r.side, r.feature?.kind ?? r.kind])))
      .toEqual({left:"kitchen",back:"bathroom",right:"bedroom"});
  }
});
test("follow-ups preserve other floors without reviving corrections", () => {
  const previous = localCallPlan([{question:"Upstairs?",answer:"bedroom"}],"en");
  const turns = [{question:"What else?", answer:"a kitchen"}];
  const next = reconcileCallPlan(previous,turns,"en")!;
  expect(next.levels).toEqual([{level:2,rooms:"bedroom, kitchen"}]);
  expect(reconcileCallPlan(next,[{question:"",answer:"Actually no kitchen"}],"en",previous)).toBe(previous);
  expect(reconcileCallPlan(next,[{question:"",answer:"no kitchen"}],"en")).toBeUndefined();
});
test("a bedroom kite uses the real room even if a different floor is visible", async () => {
  const initial = home(answer("city","4","2","kitchen","left","bedroom","right"));
  for (const prompt of ["Add a kite to the bedroom.", "add kite to bed room"]) {
    const result = await suggestPrompt(initial,prompt,"en",1,async()=>undefined);
    expect(result?.change.added).toEqual(["Upper · Bedroom · Kite"]);
    const objects = result!.change.draft!.objects;
    expect([...floorBoard(objects,0,true)!.inside.values()][0].item.label).toBe("Kite");
    const again = await suggestPrompt({...initial,objects},prompt,"en",1,async()=>undefined);
    expect(again?.change.draft).toBeNull();
    expect(again?.targets[0].targetId).toBe(objects.at(-1)?.id);
  }
});
test("duplicate bedrooms need a side and the kite follows a room swap", async () => {
  const initial = home(answer("city","4","1","two bedrooms"));
  expect(familyChange(initial,"Add a kite to the bedroom","en")).toBeUndefined();
  const board = floorBoard(initial.objects,0,false)!;
  const [first,second] = board.rooms.filter(r=>r.occupied);
  const placed = familyChange(initial,"Add kite to "+second.side+" bedroom","en")!.draft!.objects;
  const key = placed.at(-1)!.id;
  expect(floorBoard(placed,0,false)?.inside.get(key)?.side).toBe(second.side);
  const swapped = preview(placed,{type:"arrange",edits:[{section:0,upper:false,shift:{type:"wing",from:first.side,to:second.side}}]})!;
  expect(floorBoard(swapped,0,false)?.inside.get(key)?.side).toBe(first.side);
});
test("adding one more floor is reviewable and preserves existing rooms",async()=>{
  const initial = home(answer("city","4","1","bedroom with kite","left"));
  let room = initial;
  for(const level of [2,3,4]){
    const proposal = (await suggestPrompt(room,"Add one more floor","en",1,async()=>undefined))!;
    expect(proposal.change.level).toBe(level);
    expect(proposal.targets).toEqual([]);
    room={...room,objects:JSON.parse(JSON.stringify(proposal.change.draft!.objects))};
    expect(floorBoard(room.objects,0,false)?.inside.size).toBe(1);
    expect(floorBoard(room.objects,proposal.change.section,level===2)?.rooms.some(r=>r.occupied)).toBe(false);
  }
  expect(await suggestPrompt(room,"Don't add one more floor","en",1,async()=>undefined)).toBeUndefined();
});

test.each([
  ["In the upper floor, create a puja room and a store room.",1],
  ["Could we have a storeroom plus a prayer room upstairs?",1],
  ["I want a pooja room and a storage room",2],
  ["पूजा घर और भंडार कक्ष ऊपर बना दो",1],
  ["Upstairs: a mandir, a store room please",1],
] as const)("Mithu reviews a whole room list together: %s",async (text,active)=>{
  const room = home({...begin,floors:2,answers:{1:"open space, left kitchen, bathroom at the back, bedroom on the right"}});
  const before = structuredClone(room.objects);
  let calls = 0;
  const result = await suggestPrompt(room,text,"en",active,async()=>{calls++;return undefined;});
  expect(calls).toBe(0);
  expect(result?.change.level).toBe(2);
  expect(result?.change.added.slice().sort()).toEqual(["Upstairs · Puja room","Upstairs · Storeroom"]);
  expect(result?.story).toBe("");
  expect(room.objects).toEqual(before);
  const saved = result!.change.draft!.objects;
  expect(saved).toHaveLength(before.length+2);
  expect(floorBoard(saved,0,true)!.rooms.filter(r=>r.occupied).map(r=>r.feature?.kind).sort()).toEqual(["puja","storeroom"]);
  expect(floorBoard(saved,0,false)!.rooms).toEqual(floorBoard(before,0,false)!.rooms);
});

test("adding a room upstairs keeps its downstairs counterpart intact",async()=>{
  const room=home({...begin,floors:2,answers:{1:"puja room"}});
  const add=await suggestPrompt(room,"In the upper floor, create a puja room.","en",1,async()=>undefined);
  expect(add?.change.added).toEqual(["Upstairs · Puja room"]);
  const layout=add!.change.draft!.objects;
  expect(removalOptions(layout,"Remove the puja room")?.options.map(o=>o.level)).toEqual([1,2]);
});

test("one chat can create a floor, add or remove a room there and keep the other floors",async()=>{
  const start=home({...begin,floors:4,answers:{1:"study",4:"storeroom"}});
  const offline=async()=>undefined;
  const floor=await suggestPrompt(start,"Could we have another floor with a puja room and a study?","en",1,offline);
  expect(floor?.change.level).toBe(5);
  expect(floor?.change.added).toEqual(["Floor 5","Floor 5 · Puja room","Floor 5 · Study"]);
  const next={...start,objects:floor!.change.draft!.objects};
  const add=await suggestPrompt(next,"On the fifth floor, I'd like a store room please","en",1,offline);
  expect(add?.change.added).toEqual(["Floor 5 · Storeroom"]);
  const layout=add!.change.draft!.objects;
  expect(removalOptions(layout,"Remove the study")?.options).toHaveLength(2);
  expect(deletionRequest(layout,"Remove the study")).toBeUndefined();
  const edit=deletionRequest(layout,"On the 5th floor, could you please remove the study?");
  expect(edit?.section).toBe(floor?.change.section);
  const saved=preview(layout,edit!)!;
  expect(saved.some(o=>o.asset==="marker" && o.label==="Floor 5 · Study")).toBe(false);
  expect(saved.some(o=>o.asset==="marker" && o.label==="Floor 5 · Storeroom")).toBe(true);
  expect(deletionRequest(saved,"Please remove the store room from floor 5")?.section).toBe(edit?.section);
  expect(deletionRequest(saved,"पाँचवीं मंज़िल से भंडार कक्ष हटा दो")?.section).toBe(edit?.section);
  expect(deletionRequest(saved,"Do not delete the store room on floor 5")).toBeUndefined();
});

test("Mithu places a keepsake with its story, then attaches another to the same item",async()=>{
  const room=home({...begin,floors:2,answers:{2:"bedroom"}});
  const offline=async()=>undefined;
  const create=await suggestPrompt(room,"Put a kite in the upstairs bedroom and add a story to it: We flew it every Sunday.","en",1,offline);
  expect(create?.story).toBe("We flew it every Sunday.");
  expect(create?.change.added).toEqual(["Upper · Bedroom · Kite"]);
  const saved=create!.change.draft!.objects;
  const again=await suggestPrompt({...room,objects:saved},"Share a memory about the kite: We made it from paper.","en",1,offline);
  expect(again?.story).toBe("We made it from paper.");
  expect(again?.change.draft).toBeNull();
  expect(again?.targets[0].targetId).toBe(saved[create!.targets[0].index].id);
});

test("a translated room list preserves the requested floor and never accepts a conflicting floor",async()=>{
  const room=home({...begin,floors:2,answers:{1:"kitchen"}});
  const ask=async()=>({command:"puja room, storeroom",story:""});
  const translated=await suggestPrompt(room,"Upstairs, un lieu de prière et un débarras","en",1,ask);
  expect(translated?.device).toBe(false);
  expect(translated?.change.added).toEqual(["Upstairs · Puja room","Upstairs · Storeroom"]);
  expect(await suggestPrompt(room,"Upstairs, un lieu de prière et un débarras","en",1,
    async()=>({command:"ground floor: puja room, storeroom",story:""}))).toBeUndefined();
  for(const input of ["Don't add a puja room and a store room","Move the kitchen and bedroom upstairs","Add a study upstairs and a bathroom downstairs"]){
    expect(await suggestPrompt(room,input,"en",2,ask)).toBeUndefined();
  }
});

test("behind the kitchen resolves the saved ground floor kitchen and previews one storeroom",async()=>{
  const room=home({...begin, floors:2, answers:{1:"kitchen on the left",2:"kitchen on the right"}});
  const before=JSON.stringify(room);
  for(const text of ["Add a storeroom in behind the kitchen in the ground floor.", "On the ground floor, add a store room behind my kitchen","भूतल पर रसोई के पीछे एक भंडार कक्ष बना दो"]){
    const result=await suggestPrompt(room,text,"en",2,async()=>{throw Error("local placement expected")});
    expect(result?.change.added).toEqual(["Storeroom"]);
    expect(result?.placement).toMatchObject({direction:"back",alternative:false});
    expect(result?.change.level).toBe(1);
    const layout=result!.change.draft!.objects;
    expect(floorBoard(layout,0,false)?.rooms.find(r=>r.side==="back")?.feature?.kind).toBe("storeroom");
    expect(layout).toHaveLength(room.objects.length+1);
  }
  expect(JSON.stringify(room)).toBe(before);
});
test("behind never replaces a room or silently chooses between kitchens",async()=>{
  const text="Add a storeroom behind the kitchen";
  for(const [answer,separate] of [["kitchen on the left, bedroom at the back",false],["kitchen on the left, bedroom at the back, hall on the right",true]] as const){
    const room=home({...begin,answers:{1:answer}});
    const result=await suggestPrompt(room,text,"en",1,async()=>undefined);
    expect(result?.placement).toMatchObject({alternative:true,separate});
    expect(result?.change.draft?.objects.length).toBe(room.objects.length+1);
  }
  for(const answer of ["bedroom","two kitchens"]){
    const room=home({...begin,answers:{1:answer}});
    expect(await suggestPrompt(room,text,"en",1,async()=>undefined)).toBeUndefined();
  }
});
