import { it, expect } from "vitest";
import { centers, defaultHome, wings, furnished, houseWalls } from "./home";
import { interiors, interiorAssets } from "./interiors";
import { district, landmark, pathTo, canStand, distance } from "./walk";

it("includes one of each new model in a furnished house", () => {
  const furniture = furnished(defaultHome, []).filter((o) => "interior" in o);
  expect(furniture.map((o) => o.asset).sort()).toEqual(
    [...interiorAssets].sort(),
  );
  for (const key of interiorAssets) {
    const entry = interiors[key];
    expect(entry.start).not.toEqual(entry.stop);
    for (const text of [
      entry.label,
      entry.start,
      entry.stop,
      ...entry.questions,
    ]) {
      expect(text[0]).toMatch(/[a-z]/);
      expect(text[1]).toMatch(/[ऀ-ॿ]/);
    }
  }
});

for (const room of ["kitchen", "bedroom", "living"] as const) {
  it(
    "keeps every " + room + " item reachable and inside its own wing",
    () => {
      const home = { ...defaultHome, left: room, right: room, back: room };
      const inside = district(home);
      const items = furnished(home, []).filter(landmark);
      expect(new Set(items.map((o) => o.id)).size).toBe(items.length);
      for (const side of wings) {
        const [cx, cz] = centers[side];
        const here = items.filter((o) => o.id.startsWith(side + "-"));
        expect(here.filter((o) => "interior" in o)).toHaveLength(4);
        expect(canStand({ x: cx, z: cz + 0.47 }, items, inside)).toBe(true);
        for (const item of here) {
          const [w, , d] = item.size;
          const blockers = [
            ...houseWalls(home),
            ...items
              .filter((o) => o !== item && o.asset !== "neem")
              .map((o) => [o.x, o.z, o.size[0], o.size[2]]),
          ];
          for (const [x, z, width, depth] of blockers) {
            const overlapX = (w + width) / 2 - Math.abs(item.x - x);
            const overlapZ = (d + depth) / 2 - Math.abs(item.z - z);
            expect(
              Math.min(overlapX, overlapZ),
              item.id + " overlap at " + x + "," + z,
            ).toBeLessThan(0.001);
          }
          const path = pathTo({ x: 0, z: 1.25 }, item, items, item, inside);
          const last = path.at(-1)!;
          expect(path.every((p) => canStand(p, items, inside))).toBe(true);
          expect(distance(last, item), item.id).toBeLessThan(2.5);
          expect(
            (last.z - item.z) * Math.cos(item.rotation),
            item.id,
          ).toBeGreaterThan(0.3);
          expect(Math.abs(last.x - cx), item.id).toBeLessThan(
            side === "back" ? 3.9 : 1.9,
          );
          expect(Math.abs(last.z - cz), item.id).toBeLessThan(
            side === "back" ? 1.9 : 2.9,
          );
        }
      }
    },
    15000,
  );
}
