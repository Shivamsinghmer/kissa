import { expect, test } from "vitest";
import { emptyHome, localDescription, addsDetail } from "./guidedHome";
import guided from "../../messages/studio/guided.json";
import { languages } from "../languages";
import { preview } from "./room";
import { familyTargets } from "./family";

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
