import { expect, test } from "vitest";
import {
  advance,
  begin,
  familyChange,
  interviewEdit,
  splitStory,
  type Interview,
} from "./interview";
import { preview, sectionOf } from "./room";
import { floorBoard } from "./floorBoard";
import { placeFeatures, sectionPlan } from "./homeFeatures";
import { parseTurn, type Turn } from "./guideTurn";
import { emptyHome } from "./guidedHome";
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
