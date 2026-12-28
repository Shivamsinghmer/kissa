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
