import { expect, test } from "vitest";
import { floorBoard, rearrange } from "./floorBoard";
import { emptyHome } from "./guidedHome";
import { deletionRequest, roomReplacement } from "./interview";
import { preview, type Layout } from "./room";
import { removedRoom, roomsOnFloor, type RoomRemoval } from "./removeRoom";
import { roomStore, layoutKey, proposeScene } from "./roomStore";
import { familyTargets } from "./family";
import { readRoom } from "./sharedRoom";

const puja = crypto.randomUUID(),
  diya = crypto.randomUUID(),
  fourth = crypto.randomUUID();
const left: RoomRemoval = {
  type: "removeRoom",
  upper: false,
  section: 0,
  side: "left",
};
const start = preview([], {
  type: "house",
  assets: ["floor"],
  home: {
    ...emptyHome,
    left: "kitchen",
    upper: { left: "bedroom", back: "none", right: "none" },
  },
  markers: [
    { id: puja, label: "Puja room" },
    { id: crypto.randomUUID(), label: "Bedroom" },
    { id: diya, label: "Ground · Puja room · Diya" },
    { id: crypto.randomUUID(), label: "Water well" },
  ],
})!;

test("a swapped puja room loses only its own keepsake, leaving the kitchen and upstairs untouched", () => {
  const swapped = rearrange(start, 0, false, {
    type: "wing",
    from: "right",
    to: "left",
  })!;
  const next = preview(swapped, left)!;
  expect(removedRoom(swapped, next)).toMatchObject({
    edit: left,
    kind: "puja",
    inside: [{ item: { id: diya } }],
  });
  expect(
    roomsOnFloor(next, 0, false).map((r) => [r.edit.side, r.kind]),
  ).toEqual([
    ["back", "bedroom"],
    ["right", "kitchen"],
  ]);
  expect(familyTargets(next)).toEqual(
    familyTargets(swapped).filter((o) => o.id !== diya && o.id !== puja),
  );
  expect(preview(next, left)).toBeNull();
  expect(preview(next, { ...left, upper: true })).not.toBeNull();
  expect(preview(next, { ...left, section: 99 })).toBeNull();
});

test("the remaining room sets keep their offsets and sides when a built-in kitchen is removed", () => {
  const layout: Layout = start.map((o) =>
    o.asset === "floor"
      ? {
          ...o,
          arrangement: {
            "0g": {
              order: "lbr",
              pieces: {
                "b-bedroom-back-bed": [1, 0],
                "l-kitchen-side-stove": [0, 1],
              },
            },
          },
        }
      : o,
  );
  const next = preview(layout, left)!;
  const b = floorBoard(next, 0, false)!;
  expect(b.level.pieces).toEqual({ "r-bedroom-back-bed": [1, 0] });
  expect(b.pieces.find((p) => p.asset === "bed")).toMatchObject({
    x: 1,
    room: { side: "back" },
  });
  expect(b.inside.get(diya)?.side).toBe("right");
  expect(removedRoom(layout, next)).toMatchObject({
    kind: "kitchen",
    edit: left,
  });
  expect(roomsOnFloor(next, 0, true)[0].kind).toBe("bedroom");
});

test("removing the last room on floor three preserves the fourth floor and its arrangement", () => {
  const home = preview([], {
    type: "house",
    assets: ["floor"],
    home: emptyHome,
    markers: [
      { id: crypto.randomUUID(), label: "Floor 3 · Storeroom" },
      { id: crypto.randomUUID(), label: "Floor 3 · Storeroom · Kite" },
      { id: fourth, label: "Floor 4 · Bedroom", side: "right" },
    ],
  })!;
  const next = preview(home, { ...left, section: 1 })!;
  expect(next.map((o) => o.id)).toEqual(["floor-1", fourth]);
  expect(roomsOnFloor(next, 1, false)[0]).toMatchObject({
    floor: 4,
    edit: { side: "right" },
  });
  expect(removedRoom(home, next)).toMatchObject({
    floor: 3,
    kind: "storeroom",
  });
});

test.each([diya, puja, "floor1-upper-left-bedroom-wardrobe"])(
  "a late question on %s blocks approval without losing the preview",
  (target) => {
    const id = "practice-" + crypto.randomUUID();
    const data = new Map<string, string>();
    const key = layoutKey(id);
    data.set(key, JSON.stringify({ revision: 1, steps: [[], start] }));
    const store = roomStore(
      {
        getItem: (key) => data.get(key) ?? null,
        setItem: (key, v) => data.set(key, v),
      },
      key,
    );
    const edit: RoomRemoval = target.startsWith("floor")
      ? { ...left, upper: true }
      : { ...left, side: "right" };
    const draft = proposeScene(store.getScene(), edit)!;
    store.share({ id: "review", baseRevision: 1, objects: draft.objects });
    data.set(
      "kissa:memories:v1:" + id + ":" + target,
      JSON.stringify({ stories: [], questions: [{}] }),
    );
    expect(() => store.decide("review", "accept")).toThrow("room_has_memories");
    expect(store.getScene().pending?.id).toBe("review");
    expect(store.decide("review", "discard").revision).toBe(1);
    expect(() => store.undoScene(1)).toThrow("room_has_memories");
    expect(() => store.reviewProposal(draft, "accept")).toThrow(
      "room_has_memories",
    );
    if (target.startsWith("floor")) {
      const replacement = roomReplacement(start, "Replace the upstairs bedroom with a bathroom", 1)!.options[0].swap!;
      const swap = proposeScene(store.getScene(), replacement)!;
      expect(() => store.reviewProposal(swap,"accept")).toThrow("room_has_memories");
    }
    expect(store.getScene().objects).toEqual(start);
  },
);

test("Mithu only previews an explicit, unique room request", () => {
  expect(deletionRequest(start, "Delete the puja room")).toEqual({
    ...left,
    side: "right",
  });
  expect(deletionRequest(start, "मंदिर हटा दो")).toEqual({
    ...left,
    side: "right",
  });
  expect(deletionRequest(start, "remove the bedroom")).toBeUndefined();
  expect(deletionRequest(start, "remove the upper floor bedroom")).toEqual({
    ...left,
    upper: true,
  });
  expect(deletionRequest(start, "do not delete the kitchen")).toBeUndefined();
  expect(
    deletionRequest(start, "remove the diya from the puja room"),
  ).toBeUndefined();
});

test("a private layout advertises removal only after the database opts in", () => {
  const scene = {
    roomId: "x",
    revision: 1,
    objects: [],
    layoutVersion: 1 as const,
    canEdit: true,
    canUndo: false,
  };
  const upgraded = { ...scene, removalVersion: 1 };
  expect(readRoom("x", scene).removalVersion).toBeUndefined();
  expect(readRoom("x", upgraded).removalVersion).toBe(1);
});

const change = "In upper floor, I want one bathroom, remove one bedroom and add one bathroom.";
test("Mithu offers one atomic replacement on the requested floor", () => {
  const swap = roomReplacement(start,change,1)!.options[0].swap!;
  expect(swap).toMatchObject({upper:true,side:"left"});
  const draft = preview(start,swap)!;
  expect(roomsOnFloor(draft,0,true)).toMatchObject([{kind:"bathroom", edit:{side:"left"}}]);
  expect(roomsOnFloor(draft,0,false)).toEqual(roomsOnFloor(start,0,false));
  expect(roomsOnFloor(start,0,true)[0].kind).toBe("bedroom");
  expect(roomReplacement(start,"ऊपर का बेडरूम हटाकर बाथरूम बना दो",1)?.options[0].swap?.replacement?.label).toBe("Upstairs · Bathroom");
  for (const text of ["Don't replace the bedroom with a bathroom","We used to replace a bedroom with a kitchen",change+" And delete the kitchen.","Upstairs replace a bedroom with a bathroom downstairs","Remove the bedroom and add a kite","Replace the bedroom with a bedroom"]) {
    expect(roomReplacement(start,text,2)).toBeUndefined();
  }
});
test("choose among upstairs bedrooms, retain the unchosen bedroom and its ID",()=>{
  const layout = preview(start,{type:"marker",id:crypto.randomUUID(),label:"Upstairs · Bedroom"})!;
  const options = roomReplacement(layout,change,1)!.options;
  expect(options).toHaveLength(2);
  for(const option of options) {
    const next = preview(layout,option.swap!)!;
    const rooms = roomsOnFloor(next,0,true);
    expect(rooms.find(r=>r.edit.side===option.side)?.kind).toBe("bathroom");
    const other = roomsOnFloor(layout,0,true).find(r=>r.edit.side!==option.side);
    expect(rooms.find(r=>r.edit.side!==option.side)).toEqual(other);
  }
});
test("a room swap on floor three keeps its section and leaves floor four alone",()=>{
  const house = preview([], {type:"house",assets:["floor"],home:emptyHome,markers:[
    {id:crypto.randomUUID(),label:"Floor 3 · Bedroom",side:"right"},
    {id:crypto.randomUUID(),label:"Floor 4 · Study"},
  ]})!;
  const edit = roomReplacement(house,"Replace the bedroom with a bathroom on the third floor",1)!.options[0].swap!;
  const next = preview(house,edit)!;
  expect(roomsOnFloor(next,1,false)).toMatchObject([{floor:3,kind:"bathroom",edit:{side:"right"}}]);
  expect(roomsOnFloor(next,2,false)).toEqual(roomsOnFloor(house,2,false));
});
