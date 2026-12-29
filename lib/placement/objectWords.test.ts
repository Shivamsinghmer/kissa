import { expect, test, vi } from "vitest";
import { placementTerms } from "./placementTerms";
import { languages } from "../languages";
import { households } from "./household";
import { emptyHome, localDescription } from "./guidedHome";
import { floorBoard } from "./floorBoard";
import {
  localCallPlan,
  placementRooms,
  reconcileCallPlan,
  spokenEdit,
  suggestPrompt,
} from "./interview";
import { preview } from "./room";

const offline = vi.fn(async () => undefined);
function saved(
  answer = "kitchen on the left, bathroom at the back, bedroom on the right",
) {
  const plan = localCallPlan([{ question: "Ground floor?", answer }], "en");
  return {
    revision: 1,
    canUndo: false,
    objects: preview([], spokenEdit(plan)!)!,
  };
}

test("each model has the same durable identity in Hindi and English", async () => {
  const room = saved();
  for (const [, , entries] of households) {
    for (const [, en, hi] of entries) {
      const a = await suggestPrompt(
        room,
        "बाथरूम में " + hi + " रखो",
        "en",
        1,
        offline,
      );
      const b = await suggestPrompt(
        room,
        "Put a " + en + " in the bathroom",
        "hi",
        1,
        offline,
      );
      expect(a?.change.added, hi).toEqual(["Ground · Bathroom · " + en]);
      expect(b?.change.added, en).toEqual(a?.change.added);
    }
  }
  expect(offline).not.toHaveBeenCalled();
});

test.each([
  ["hi", "बाथरूम में मग्गा रख दो"],
  ["en", "bathroom mein mugga rakho"],
  ["en", "put a magga in the bath room"],
  ["en", "put a bathing mug in the bathroom"],
  ["bn", "বাথরুমে মগ রাখো"],
  ["ta", "குளியலறையில் மக் வை"],
  ["ur", "باتھ روم میں مگ رکھ دو"],
  ["te", "బాత్రూంలో మగ్గు పెట్టు"],
  ["gu", "બાથરૂમ માં મગ મૂકો"],
  ["pa", "ਬਾਥਰੂਮ ਵਿੱਚ ਮੱਗ ਰੱਖੋ"],
])("local bathing mug in %s — %s", async (locale, prompt) => {
  const result = await suggestPrompt(saved(), prompt, locale, 1, async () => {
    throw Error("unexpected cloud call");
  });
  expect(result?.change.added).toEqual(["Ground · Bathroom · Water mug"]);
});

test("here targets the visited bathroom, never a guessed courtyard", async () => {
  const room = saved();
  const prompt = "मग्गा यहाँ रखो क्योंकि नानी इससे पौधों को पानी देती थीं।";
  const bathroom = room.objects.find(
    (o) => o.asset === "marker" && o.label === "Bathroom",
  )!;
  expect(await suggestPrompt(room, prompt, "hi", 1, offline)).toBeUndefined();
  const place = placementRooms(room, prompt, "hi", 1, 0, bathroom.id)?.current;
  expect(place?.name).toBe("Bathroom");
  const proposal = await suggestPrompt(room, prompt, "hi", 1, offline, place);
  expect(proposal?.story).toBe("नानी इससे पौधों को पानी देती थीं।");
  const objects = proposal!.change.draft!.objects;
  const [mug] = floorBoard(objects, 0, false)!.inside.values();
  expect(mug).toMatchObject({ side: "back", item: { label: "Water mug" } });
  expect(
    placementRooms({ ...room, objects }, prompt, "hi", 1, 0, mug.item.id)
      ?.current,
  ).toEqual(place);
  expect(floorBoard(room.objects, 0, false)!.inside.size).toBe(0);
});

test("a bucket, mug and lota share a review but have separate model IDs", async () => {
  const room = saved();
  const result = await suggestPrompt(
    room,
    "बाथरूम में बाल्टी, मग्गा और लोटा रखो",
    "hi",
    1,
    offline,
  );
  const board = floorBoard(result!.change.draft!.objects, 0, false)!;
  expect([...board.inside.values()].map((x) => x.item.label).sort()).toEqual([
    "Bucket",
    "Lota",
    "Water mug",
  ]);
  expect(result!.targets).toHaveLength(3);
  expect(new Set(result!.targets.map((t) => t.index)).size).toBe(3);
});

test("do not confuse a word fragment or a refusal with a placement", async () => {
  for (const phrase of ["mugger", "smug", "मग्गावाला", "cupboard", "magazine"])
    expect(
      localDescription(phrase, emptyHome, "hi").households,
    ).toBeUndefined();
  for (const phrase of [
    "मग्गा मत रखो",
    "mugga mat rakho",
    "মগ রেখো না",
    "don't put a mugga here",
  ])
    expect(
      await suggestPrompt(saved(), phrase, "hi", 1, offline),
    ).toBeUndefined();
});

test("a stale interview response cannot drop the mug from the only room", () => {
  const previous = localCallPlan([{ question: "", answer: "bathroom" }], "hi");
  const plan = reconcileCallPlan(
    previous,
    [{ question: "और क्या था?", answer: "यहाँ मग्गा रखो" }],
    "hi",
    previous,
  )!;
  expect(plan.outside).toBe("");
  const inside = floorBoard(preview([], spokenEdit(plan)!)!, 0, false)!.inside;
  expect([...inside.values()][0]?.item.label).toBe("Water mug");
});

test.each(languages)(
  "the %s vocabulary maps to the same models even in an English interface",
  (locale) => {
    const words = placementTerms[locale];
    const text = ["Bathroom", "Bucket", "Water mug", "Lota", "Kite"]
      .map((key) => words[key])
      .join(", ");
    for (const ui of new Set([locale, "en"])) {
      const result = localDescription(text, emptyHome, ui);
      expect(result.households?.sort()).toEqual([
        "bucket",
        "kite",
        "lota",
        "water-mug",
      ]);
      expect(result.features?.[0]?.kind).toBe("bathroom");
      const opts = placementRooms(
        saved(),
        words["Here"] + " " + words["Water mug"],
        ui,
        1,
        0,
      );
      expect(opts?.options.some((o) => o.name === "Bathroom")).toBe(true);
    }
  },
);

test("an interviewer can refer to a bathroom that is already on the plan", () => {
  const previous = localCallPlan(
    [{ question: "", answer: "a kitchen and a bathroom" }],
    "en",
  );
  const turns = [
    { question: "बाथरूम में क्या था?", answer: "बाल्टी और मग्गा" },
  ];
  const next = reconcileCallPlan(previous, turns, "hi", previous)!;
  expect(next.outside).toBe("");
  const layout = preview([], spokenEdit(next)!)!;
  const board = floorBoard(layout, 0, false)!;
  const bath = board.rooms.find((r) => r.feature?.kind === "bathroom")!;
  expect([...board.inside.values()].map((x) => [x.side, x.item.label])).toEqual(
    [
      [bath.side, "Bucket"],
      [bath.side, "Water mug"],
    ],
  );
});

test("romanized and spoken refusals stay local, while the story may contain a negative", async () => {
  const ask = vi.fn(async () => undefined);
  for(const command of ["bathroom mein mugga na rakho", "बाथरूम में मग्गा न रखो"])
    expect(await suggestPrompt(saved(),command,"hi",1,ask)).toBeUndefined();
  expect(ask).not.toHaveBeenCalled();
  const note = await suggestPrompt(saved(), "Add a story to the bucket: We did not use this in winter.", "en",1,ask);
  expect(note?.story).toBe("We did not use this in winter.");
});

test("Marathi then does not add a second object", () => {
  expect(localDescription("मग बाथरूम मध्ये बादली ठेव",emptyHome,"mr").households).toEqual(["bucket"]);
});

test.each(["left","right"])("a mug stays with the %s bathroom named by the interviewer", side=>{
  const previous = localCallPlan([{question:"Ground floor?",answer:"bathroom on the left, bathroom on the right"}],"en");
  const next = reconcileCallPlan(previous,[{question:side+" bathroom",answer:"mug"}],"en",previous)!;
  expect(next.outside).toBe("");
  const layout = preview([], spokenEdit(next)!)!;
  const board = floorBoard(layout,0,false)!;
  expect([...board.inside.values()].map(x=>[x.side,x.item.label])).toEqual([[side,"Water mug"]]);
});
