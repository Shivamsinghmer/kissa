import { expect, test } from "vitest";
import { defaultHome, firstFloor, describeHome } from "./home";
import { familyTargets } from "./family";
import { privateLayout } from "./sharedRoom";
import { preview, layoutSchema } from "./room";
import { households } from "./household";
import { memoryPrompt } from "../memories/prompts";
import { assets } from "../scene";

test("a house revision preserves existing beds and creates independent approved targets", () => {
  const before = privateLayout(
    [],
    preview([], { type: "add", assets: ["charpai", "charpai"] })!,
  );
  const home = {
    ...defaultHome,
    upper: { ...firstFloor, right: "bedroom" as const },
  };
  const layout = preview(before, { type: "house", home, assets: ["radio"] })!;
  expect(before[0]).not.toHaveProperty("home");
  expect(layout[1]).toEqual(before[1]);
  expect(layout[2]).toEqual(before[2]);
  const shared = privateLayout(before, layout);
  const targets = familyTargets(shared);
  expect(targets.filter((t) => t.asset === "nightstand")).toHaveLength(3);
  expect(new Set(targets.map((t) => t.id)).size).toBe(targets.length);
  expect(targets.every((t) => t.id.length <= 64)).toBe(true);
  expect(familyTargets(shared, true).map((t) => t.id)).toEqual(
    targets.map((t) => t.id),
  );
  expect(
    familyTargets(
      preview(shared, { type: "resize", width: 10, depth: 8 })!,
    ).map((t) => t.id),
  ).toEqual(targets.map((t) => t.id));
});

test("only a valid approved floor can introduce a house", () => {
  const layout = preview([], {
    type: "house",
    home: defaultHome,
    assets: ["radio"],
  })!;
  expect(
    layoutSchema.safeParse([
      { ...layout[0], home: { ...defaultHome, private: "untrusted" } },
    ]).success,
  ).toBe(false);
  expect(
    layoutSchema.safeParse([layout[0], { ...layout[1], home: defaultHome }])
      .success,
  ).toBe(false);
  expect(
    describeHome("गाँव, बाईं ओर रसोई और दाईं ओर शयनकक्ष", defaultHome),
  ).toEqual(defaultHome);
});

test("all household models and courtyard pieces have specific bilingual prompts", () => {
  const prompts = new Set<string>();
  for (const [, , group] of households)
    for (const [, en, hi] of group) {
      const item = {
        asset: "marker",
        title: en,
        id: "a",
        walkId: "a",
        interior: false,
      };
      prompts.add(memoryPrompt(item, false));
      expect(memoryPrompt({ ...item, title: hi }, true)).toBe(
        memoryPrompt(item, true),
      );
    }
  expect(prompts.size).toBe(households.flatMap(([, , group]) => [...group]).length);
  for (const asset of assets)
    expect(
      memoryPrompt(
        { asset, id: "x", walkId: "x", interior: false, title: "generic" },
        false,
      ),
    ).not.toContain("generic");
});
