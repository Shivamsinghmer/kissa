import { it, expect } from "vitest";
import {
  defaultHome,
  describeHome,
  firstFloor,
  foot,
  landing,
  upperItems,
  homeSchema,
  furnished,
} from "./home";
import {
  terrace,
  canStand,
  pathTo,
  distance,
  district,
  landmark,
} from "./walk";
it("keeps old plans single-storey and edits upper rooms independently", () => {
  expect(homeSchema.parse(defaultHome)).toEqual(defaultHome);
  const old = { ...defaultHome, upper: { ...firstFloor } };
  const changed = describeHome(
    "Blue two-storey house, upstairs kitchen on the right, bedroom on the left",
    old,
  )!;
  expect(changed).toMatchObject({
    left: "bedroom",
    right: "bedroom",
    upper: { right: "kitchen", back: "bedroom" },
  });
  expect(
    describeHome(
      "bedroom on the left, kitchen downstairs on the right",
      old,
      true,
    ),
  ).toMatchObject({
    left: old.left,
    right: "kitchen",
    upper: { left: "bedroom" },
  });
  expect(old.upper).toEqual(firstFloor);
  expect(
    describeHome("दो मंज़िला घर, ऊपर बाईं ओर रसोई", defaultHome)?.upper?.left,
  ).toBe("kitchen");
  expect(describeHome("single storey", changed)?.upper).toBeUndefined();
  expect(describeHome("three floors", old)).toBeNull();
  expect(
    homeSchema.safeParse({ ...old, upper: { left: "office" } }).success,
  ).toBe(false);
});
it("connects the lane, stairs and all upstairs rooms without falling through the gallery", () => {
  for (const room of ["kitchen", "bedroom", "living"] as const) {
    const home = {
      ...defaultHome,
      upper: { left: room, right: room, back: room },
    };
    const down = furnished(home, []).filter(landmark);
    const ground = district(home);
    expect(ground(foot)).toBe(true);
    expect(ground({ x: 6, z: 3.8 })).toBe(false);
    expect(
      distance(
        pathTo({ x: 7, z: 9.25 }, foot, down, undefined, ground).at(-1)!,
        foot,
      ),
    ).toBeLessThan(0.23);
    const items = upperItems(home),
      inside = terrace(home);
    expect(new Set([...down, ...items].map((o) => o.id)).size).toBe(
      down.length + items.length,
    );
    expect(inside({ x: 0, z: 2 })).toBe(false);
    expect(inside({ x: -2.5, z: -1.7 })).toBe(false);
    expect(inside(landing)).toBe(true);
    for (const goal of [
      { x: -6, z: 0.47 },
      { x: 6, z: 0.47 },
      { x: 0, z: -4.53 },
    ]) {
      const path = pathTo(landing, goal, items, undefined, inside);
      expect(path.every((p) => canStand(p, items, inside))).toBe(true);
      expect(distance(path.at(-1)!, goal)).toBeLessThan(1.4);
    }
  }
});
