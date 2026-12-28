import { test, expect } from "vitest";
import { emptyHome, localDescription } from "./guidedHome";
import { featureName } from "./homeFeatures";
import { floorBoard } from "./floorBoard";
import { familyTargets } from "./family";
import { layoutSchema, preview, type Edit } from "./room";
import { privateLayout } from "./sharedRoom";

function example() {
  const d = localDescription(
    "Left bedroom, kitchen on the right. Upstairs a bedroom and a bathroom.",
    emptyHome,
    "en",
  );
  return privateLayout(
    [],
    preview([], {
      type: "house",
      assets: d.actions,
      home: d.plan!,
      markers: d.features?.map((f) => ({
        id: crypto.randomUUID(),
        label: featureName(f, false),
      })),
    })!,
  );
}
test("swaps bedrooms with kitchens and retains the original bed ID and placement", () => {
  const before = example();
  const first = familyTargets(before).find(
    (o) => o.asset === "bed" && !o.walkId.startsWith("upper"),
  )!;
  const start = floorBoard(before, 0, false)!;
  const bed = start.pieces.find((o) => o.asset === "bed")!;
  expect(bed.room.side).toEqual("left");
  const action: Edit = {
    type: "arrange",
    edits: [
      {
        section: 0,
        upper: false,
        shift: { type: "piece", key: bed.key, x: -6, z: 0.25 },
      },
      {
        section: 0,
        upper: false,
        shift: { type: "wing", from: "left", to: "right" },
      },
    ],
  };
  const after = layoutSchema.parse(
    JSON.parse(JSON.stringify(preview(before, action))),
  );
  expect(
    floorBoard(after, 0, false)!.pieces.find((o) => o.asset === "bed"),
  ).toMatchObject({ x: 6, z: 0.25, room: { side: "right" } });
  expect(familyTargets(after).find((o) => o.id === first.id)?.title).toContain(
    "right",
  );
  expect(
    familyTargets(after)
      .map((o) => o.id)
      .sort(),
  ).toEqual(
    familyTargets(before)
      .map((o) => o.id)
      .sort(),
  );
  expect(floorBoard(after, 0, true)).toMatchObject({ level: { order: "lbr" } });
  expect(before[0]).not.toHaveProperty("arrangement");
});
test("an upstairs set can be moved to a vacant bay without losing its landmark", () => {
  const home = example();
  const board = floorBoard(home, 0, true)!;
  const source = board.rooms.find((r) => r.feature?.kind === "bathroom")!;
  const to = board.rooms.find((r) => !r.occupied)!;
  const updated = preview(home, {
    type: "arrange",
    edits: [
      {
        section: 0,
        upper: true,
        shift: { type: "wing", from: source.side, to: to.side },
      },
    ],
  })!;
  expect(
    floorBoard(updated, 0, true)!.rooms.find((r) => r.side === to.side)?.feature
      ?.item.id,
  ).toEqual(source.feature?.item.id);
});
test("invalid furniture drops, malformed order and arrangement on a non-floor fail", () => {
  const home = example();
  const board = floorBoard(home, 0, false)!;
  const bed = board.pieces.find((o) => o.asset === "bed")!;
  for (const [x, z] of [
    [-6, 2],
    [0, 0],
    [-4.25, 0],
    [-6, 0.11],
  ]) {
    expect(
      preview(home, {
        type: "arrange",
        edits: [
          {
            section: 0,
            upper: false,
            shift: { type: "piece", key: bed.key, x, z },
          },
        ],
      }),
    ).toBeNull();
  }
  expect(
    layoutSchema.safeParse(
      home.map((o) => ({
        ...o,
        arrangement: { "0g": { order: "lll", pieces: {} } },
      })),
    ).success,
  ).toBe(false);
  expect(
    layoutSchema.safeParse(
      home.map((o) => (o.asset === "marker" ? { ...o, arrangement: {} } : o)),
    ).success,
  ).toBe(false);
});

test("descriptions accumulate separate requests and retain directions", () => {
  const d = localDescription(
    "A bedroom and another bedroom. Upstairs a bathroom on the right. A radio on the left and another radio on the right.",
    emptyHome,
    "en",
  );
  expect(Object.values(d.plan!).filter((v) => v === "bedroom")).toHaveLength(2);
  expect(d.copies).toEqual(["radio"]);
  const layout = preview([], {
    type: "house",
    home: d.plan!,
    assets: d.actions,
    positions: d.positions,
    markers: [
      ...d.features!.map((f) => ({
        id: crypto.randomUUID(),
        label: featureName(f, false),
        side: f.side,
      })),
      {
        id: crypto.randomUUID(),
        label: "Radio",
        location: d.copyPositions?.[0],
      },
    ],
  })!;
  expect(
    floorBoard(layout, 0, true)!.rooms.find((r) => r.side === "right")?.feature
      ?.kind,
  ).toBe("bathroom");
  expect(layout.find((o) => o.asset === "radio")?.x).toBeLessThan(0);
  expect(
    layout.find((o) => o.asset === "marker" && o.label === "Radio")?.x,
  ).toBeGreaterThan(0);
  expect(localDescription("0 radios", emptyHome, "en").actions).toEqual([]);
});
