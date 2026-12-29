import { expect, test } from "vitest";
import { emptyHome, localDescription, addsDetail } from "./guidedHome";
import guided from "../../messages/studio/guided.json";
import { languages } from "../languages";
import { preview } from "./room";
import { featureName, placeFeatures } from "./homeFeatures";
import { canStand, district, pathTo } from "./walk";
import { familyTargets } from "./family";

test("an upper-floor correction compares with its own floor", () => {
  const base = {...emptyHome, upper: {left:"none", right:"kitchen", back:"none"} as const};
  expect(localDescription("upstairs bedroom on the right",base,"en").plan?.upper?.right).toBe("bedroom");
});

test("new descriptions only add the requested room and objects", () => {
  const base = { ...emptyHome, setting: "city" as const };
  const { actions, plan } = localDescription(
    "Bedroom on the right and a radio",
    base,
    "en",
  );
  expect(actions).toEqual(["radio"]);
  expect(plan).toEqual({ ...base, right: "bedroom" });
  const layout = preview([], { type: "house", home: plan!, assets: actions });
  const targets = familyTargets(layout!);
  expect(targets.some((o) => o.asset === "wardrobe")).toBe(true);
  expect(targets.some((o) => o.asset === "stove" || o.asset === "sofa")).toBe(
    false,
  );
  expect(localDescription("A neem tree", base, "en")).toEqual({
    actions: ["neem"],
    plan: null,
  });
  expect(localDescription("बाईं ओर रसोई थी", base, "hi").plan).toEqual({
    ...base,
    left: "kitchen",
  });
  expect(localDescription("upstairs kitchen", base, "en").plan?.upper).toEqual({
    left: "kitchen",
    right: "none",
    back: "none",
  });
  expect(localDescription("kitchen", plan!, "en").plan).toEqual({
    ...base,
    left: "kitchen",
    right: "bedroom",
  });
});
test("duplicates, negative and unrelated descriptions do not invent rooms", () => {
  for (const text of [
    "no radio",
    "हटाओ नीम",
    "zzz",
    "a crowded street",
    "electricity",
    "neem tree",
    "no kitchen on the left",
  ]) {
    const { actions, plan } = localDescription(text, emptyHome, "en");
    expect(addsDetail(["floor", "neem"], actions, emptyHome, plan)).toBe(false);
  }
});
test("guided labels and local room vocabulary cover every interface language", () => {
  expect(Object.keys(guided).sort()).toEqual(
    languages.filter((l) => l !== "en" && l !== "hi").sort(),
  );
  for (const [locale, copy] of Object.entries(guided)) {
    expect(Object.keys(copy)).toEqual(Object.keys(guided.ta));
    expect(Object.values(copy).every((value) => value.trim())).toBe(true);
    expect(
      localDescription(copy.Kitchen, emptyHome, locale).plan?.left,
      locale,
    ).toBe("kitchen");
  }
});

test("the last sentence of long descriptions changes real geometry, not only labels", () => {
  const intro = "We spent the whole summer in this family home. ".repeat(40);
  const make = (ending: string) => {
    const d = localDescription(intro + ending, emptyHome, "en");
    const items = preview([], {
      type: "house",
      home: d.plan!,
      assets: d.actions,
      positions: d.positions,
    });
    expect(items).not.toBeNull();
    return {
      plan: d.plan,
      tree: items!.find((o) => o.asset === "neem")!,
      radio: items!.find((o) => o.asset === "radio")!,
    };
  };
  const a = make(
    "Kitchen on the left. Two bedrooms upstairs. Neem tree on the right, radio at the front.",
  );
  const b = make(
    "Kitchen on the right. Upstairs a hall at the back. Neem tree on the left and a radio at the back.",
  );
  expect(a.plan?.left).toBe("kitchen");
  expect(b.plan?.right).toBe("kitchen");
  expect(
    Object.values(a.plan!.upper!).filter((r) => r === "bedroom"),
  ).toHaveLength(2);
  expect(b.plan?.upper?.back).toBe("living");
  expect(a.tree.x).toBeGreaterThan(0);
  expect(b.tree.x).toBeLessThan(0);
  expect(a.radio.z).toBeGreaterThan(0);
  expect(b.radio.z).toBeLessThan(0);
});
test("Hindi, negated details and recognised household models stay separate", () => {
  const d = localDescription(
    "नीचे बाईं ओर रसोई थी। ऊपर दाईं ओर शयनकक्ष था। आँगन में नीम था। रेडियो नहीं था। सिलाई मशीन और पतंग।",
    emptyHome,
    "hi",
  );
  expect(d.plan?.left).toBe("kitchen");
  expect(d.plan?.upper?.right).toBe("bedroom");
  expect(d.actions).toContain("neem");
  expect(d.actions).not.toContain("radio");
  expect(d.households).toEqual(["sewing-machine", "kite"]);
});
test("a direction can change an existing object's spot without replacing it", () => {
  const previous = preview([], {
    type: "house",
    home: emptyHome,
    assets: ["radio", "neem"],
  })!;
  const d = localDescription("Move the radio to the left", emptyHome, "en");
  const after = preview(previous, {
    type: "house",
    home: emptyHome,
    assets: d.actions,
    positions: d.positions,
  })!;
  expect(after.find((o) => o.asset === "radio")!.x).toBeLessThan(0);
  expect(after.map((o) => o.id)).toEqual(previous.map((o) => o.id));
  expect(after.find((o) => o.asset === "neem")).toEqual(
    previous.find((o) => o.asset === "neem"),
  );
});

test("explicit rooms and outdoor mango survive approval serialization on separate floors", () => {
  const result = localDescription(
    "A two-storey cottage. Ground floor had a hall, which was big, a kitchen and a bedrroom. A mango tree beside it and on the first floor a store room and a bathroom.",
    emptyHome,
    "en",
  );
  expect(result.plan).toEqual({
    ...emptyHome,
    left: "kitchen",
    right: "bedroom",
    back: "living",
    upper: { left: "none", right: "none", back: "none" },
  });
  expect(result.actions).toEqual([]);
  expect(result.households).toBeUndefined();
  const markers = result.features!.map((f) => ({
    id: crypto.randomUUID(),
    label: featureName(f, false),
  }));
  expect(markers.map((m) => m.label)).toEqual([
    "Mango tree",
    "Upstairs · Storeroom",
    "Upstairs · Bathroom",
  ]);
  const saved = preview([], {
    type: "house",
    home: result.plan!,
    assets: result.actions,
    markers,
  });
  expect(saved).toBeTruthy();
  const scene: NonNullable<typeof saved> = JSON.parse(JSON.stringify(saved));
  const floor = scene.find((o) => o.asset === "floor");
  if (floor?.asset !== "floor" || !floor.home) throw Error("missing house");
  const view = placeFeatures(
    floor.home,
    scene.filter((o) => o.asset === "marker"),
  );
  expect(view.onLevel(false).map((f) => f.kind)).toEqual(["mango"]);
  expect(view.onLevel(false)[0].item.z).toBeGreaterThan(floor.size[2] / 2);
  expect(view.onLevel(true).map((f) => [f.side, f.kind])).toEqual([
    ["left", "storeroom"],
    ["right", "bathroom"],
  ]);
  expect(
    familyTargets(scene)
      .filter((o) => o.asset === "marker")
      .map((o) => o.id),
  ).toEqual(markers.map((o) => o.id));
  expect(scene).toEqual(saved);
  expect(
    preview(scene, {
      type: "house",
      home: {
        ...floor.home,
        upper: { left: "living", back: "bedroom", right: "none" },
      },
      assets: [],
    })?.find((o) => o.asset === "marker" && o.section === 1)?.id,
  ).toBe(markers[2].id);
});

test("other tree species, explicit hall directions and negated models stay distinct", () => {
  const d = localDescription(
    "A large hall on the right, no bathroom, a neem tree and a mango-tree. Upstairs a bed room.",
    emptyHome,
    "en",
  );
  expect(d.actions).toEqual(["neem"]);
  expect(d.features).toEqual([{ kind: "mango", upper: false }]);
  expect(d.plan?.right).toBe("living");
  expect(d.plan?.upper?.left).toBe("bedroom");
  const h = localDescription(
    "आम का पेड़। ऊपर स्टोर रूम और स्नानघर।",
    emptyHome,
    "hi",
  );
  expect(h.actions).toEqual([]);
  expect(h.features?.map((f) => f.kind)).toEqual([
    "mango",
    "storeroom",
    "bathroom",
  ]);
});

test("a home mandir is a puja room, separate from a loose prayer plate", () => {
  for (const name of ["poojaroom", "puja ghar", "mandir", "prayer room", "पूजा का कमरा", "मंदिर", "பூஜை அறை", "పూజ గది"]) {
    expect(localDescription("upstairs on the right " + name, emptyHome, "en").features, name)
      .toEqual([{kind:"puja",upper:true,side:"right"}]);
  }
  const plate=localDescription("a pooja thali",emptyHome,"en");
  expect(plate.households).toEqual(["puja-thali"]);
  expect(localDescription("थाली और पूजा की थाली",emptyHome,"hi").households).toEqual(["thali","puja-thali"]);
  expect(plate.features).toBeUndefined();
});

test("everyday room sets and a hand pump can share a two-storey plan", () => {
  const d = localDescription(
    "Dining hall, a puja room and a handpump. Upstairs a study and a wash area.",
    emptyHome,
    "en",
  );
  expect(d.actions).toEqual(["pump"]);
  expect(d.features?.map((f) => [f.kind, f.upper])).toEqual([
    ["dining", false],
    ["puja", false],
    ["study", true],
    ["laundry", true],
  ]);
  expect(d.plan?.left).toBe("none");
  const saved = preview([], {
    type: "house",
    home: d.plan!,
    assets: d.actions,
    markers: d.features!.map((f) => ({
      id: crypto.randomUUID(),
      label: featureName(f, false),
    })),
  });
  expect(saved?.filter((o) => o.asset === "marker")).toHaveLength(4);
  expect(saved?.some((o) => o.asset === "pump")).toBe(true);
  for (const pump of [
    "handpumps",
    "hand-pump",
    "hand pump",
    "हैंड पंप",
    "नलका",
    "चापाकल",
  ]) {
    expect(localDescription(pump, emptyHome, "hi").actions).toEqual(["pump"]);
  }
  expect(
    localDescription("Puja thali and a plastic stool", emptyHome, "en")
      .features,
  ).toBeUndefined();
  const basics = localDescription(
    "Toilet, a bucket and mug, lota, garden tap, stool, water drum and air cooler",
    emptyHome,
    "en",
  );
  expect(basics.features).toEqual([{ kind: "toilet", upper: false }]);
  expect(basics.households).toEqual([
    "bucket",
    "water-mug",
    "lota",
    "plastic-stool",
    "water-drum",
    "water-tap",
    "air-cooler",
  ]);
});

test("wells stay outside, separate from hand pumps and ordinary adjectives", () => {
  for (const text of [
    "a well",
    "well (kuan)",
    "kuan",
    "कुआँ",
    "कुंआ",
    "कुएँ के पास",
    "our stone well",
  ]) {
    expect(localDescription(text, emptyHome, "en").features, text).toEqual([
      { kind: "well", upper: false },
    ]);
  }
  for (const text of [
    "a well-lit kitchen",
    "well maintained house",
    "a radio as well",
    "no well",
  ]) {
    expect(
      localDescription(text, emptyHome, "en").features,
      text,
    ).toBeUndefined();
  }
  const d = localDescription(
    "A well, a mango tree and a hand pump.",
    emptyHome,
    "en",
  );
  expect(d.actions).toEqual(["pump"]);
  expect(d.features?.map((f) => f.kind)).toEqual(["well", "mango"]);
  const layout = preview([], {
    type: "house",
    home: emptyHome,
    assets: d.actions,
    markers: d.features!.map((f) => ({
      id: crypto.randomUUID(),
      label: featureName(f, false),
    })),
  })!;
  const view = placeFeatures(
    emptyHome,
    layout.filter((o) => o.asset === "marker"),
  );
  const items = view.project([], false);
  const well = items[0];
  expect(canStand({ x: well.x + 0.88, z: well.z }, items)).toBe(false);
  const path = pathTo({ x: 0, z: 2 }, well, items, well, district(view.shell));
  const stop = path.at(-1)!;
  expect(Math.hypot(well.x - stop.x, well.z - stop.z)).toBeGreaterThan(2.9);
});
