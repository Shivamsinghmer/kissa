import { describeHome, defaultHome, furnished, homeSchema } from "./home";
import { district, vendors } from "./walk";
import { expect, it } from "vitest";
import { assets } from "../scene";
import { place } from "./demo";
import { canStand, distance, entrance, landmark, pathTo } from "./walk";
const scene = place([...assets, "charpai"]);
it("walks around furniture to a view of every object", () => {
  let at = entrance(scene);
  for (const object of scene.filter(landmark)) {
    const path = pathTo(at, object, scene, object);
    for (const p of path) {
      expect(canStand(p, scene)).toBe(true);
      expect(distance(at, p)).toBeCloseTo(0.25);
      at = p;
    }
    expect(distance(at, object)).toBeLessThan(2.5);
  }
});
it("stops at walls, trunks and furniture even if a destination is unreachable", () => {
  for (const p of [
    { x: 0, z: -3 },
    { x: -2.5, z: -1.7 },
    { x: -1.5, z: 1.75 },
  ])
    expect(canStand(p, scene)).toBe(false);
  const last = pathTo(entrance(scene), { x: -22, z: 42 }, scene).at(-1)!;
  expect(canStand(last, scene)).toBe(true);
});
it("previews house instructions in English, Hindi and Hinglish", () => {
  expect(
    describeHome("गाँव में नीला घर, दाईं ओर रसोई, बाईं ओर बैठक", defaultHome),
  ).toMatchObject({
    setting: "village",
    left: "living",
    right: "kitchen",
    finish: "blue",
  });
  expect(
    describeHome("pink city house, bedroom on the left", defaultHome),
  ).toMatchObject({ setting: "city", left: "bedroom", finish: "rose" });
  expect(describeHome("gaon, daayi taraf rasoi", defaultHome)?.right).toBe(
    "kitchen",
  );
  expect(describeHome("not a city", defaultHome)).toBeNull();
  expect(describeHome("two charpais", defaultHome)).toBeNull();
  expect(
    homeSchema.safeParse({ ...defaultHome, right: "unknown" }).success,
  ).toBe(false);
});
it("connects the street, all rooms and both neighbors without crossing walls", () => {
  const items = [...furnished(defaultHome, []).filter(landmark), ...vendors];
  const inside = district(defaultHome);
  expect(inside({ x: 0, z: 3 })).toBe(true);
  expect(inside({ x: 3, z: 3 })).toBe(false);
  expect(district({ ...defaultHome, left: "none" })({ x: -6, z: 0 })).toBe(
    false,
  );
  let start = { x: 7, z: 9.25 };
  for (const goal of [
    { x: 0, z: 1.28 },
    { x: -6, z: 0 },
    { x: 6, z: 0 },
    { x: 0, z: -5 },
    { x: 0, z: -9.72 },
    ...vendors,
  ]) {
    const path = pathTo(
      start,
      goal,
      items,
      "asset" in goal ? goal : undefined,
      inside,
    );
    expect(path.every((p) => canStand(p, items, inside))).toBe(true);
    start = path.at(-1)!;
    expect(distance(start, goal)).toBeLessThan("asset" in goal ? 2.5 : 0.26);
  }
});
