import { expect, test } from "vitest";
import {
  advance,
  begin,
  familyChange,
  interviewEdit,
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
