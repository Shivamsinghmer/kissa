import { expect, test } from "vitest";
import { emptyHome, localDescription } from "./guidedHome";
import { featureName, placeFeatures, sectionPlan } from "./homeFeatures";
import { layoutSchema, preview, sectionItems, sectionOf } from "./room";
import { privateLayout, readRoom } from "./sharedRoom";
import { familyTargets } from "./family";

test("a large house can be shared, reopened, expanded and addressed by marker ID", () => {
  const d = localDescription(
    "6 bedrooms, kitchen, hall, study. Upstairs 5 bathrooms, a puja room and a storeroom. 90 buckets, a mango tree and a well.",
    emptyHome,
    "en",
  );
  expect(d.households).toHaveLength(90);
  expect(
    d.features?.filter((f) => f.kind === "bathroom" && f.upper),
  ).toHaveLength(5);
  const labels = [
    ...d.features!.map((f) => featureName(f, false)),
    ...d.households!.map(() => "Bucket"),
  ];
  const markers = labels.map((label) => ({ label, id: crypto.randomUUID() }));
  const result = preview([], {
    type: "house",
    home: d.plan!,
    assets: d.actions,
    markers,
  })!;
  expect(result).toHaveLength(markers.length + 1);
  const saved = privateLayout([], result);
  const room = readRoom(
    "test",
    JSON.parse(
      JSON.stringify({
        layoutVersion: 1,
        markerVersion: 1,
        homeVersion: 1,
        roomId: "test",
        objects: saved,
        revision: 1,
        canUndo: true,
        canEdit: true,
      }),
    ),
  );
  const sections = new Set(room.objects.map(sectionOf));
  expect(sections.size).toBeGreaterThan(2);
  for (const index of sections) {
    const objects = sectionItems(room.objects, index);
    const view = placeFeatures(
      sectionPlan(d.plan!, index),
      objects.filter((o) => o.asset === "marker"),
    );
    expect(view.missing).toEqual([]);
  }
  const next = preview(room.objects, {
    type: "marker",
    label: "Radio",
    id: crypto.randomUUID(),
  })!;
  expect(next.slice(0, -1)).toEqual(room.objects);
  expect(familyTargets(next).filter((t) => t.asset === "marker")).toHaveLength(
    markers.length + 1,
  );
  expect(layoutSchema.safeParse([...next, next[1]]).success).toBe(false);
});

test("large collections get independent footprints with no overlaps inside a section", () => {
  const markers = Array.from({ length: 210 }, (_, i) => ({
    id: crypto.randomUUID(),
    label: "Object " + i,
  }));
  const items = preview([], {
    type: "house",
    home: emptyHome,
    assets: [],
    markers,
  })!;
  expect(items.length).toBe(211);
  expect(layoutSchema.safeParse(items).success).toBe(true);
  const next = items.find((o) => sectionOf(o) === 1)!;
  expect(next).toMatchObject({ x: 0, z: 0 });
  expect(
    layoutSchema.safeParse(
      items.map((o) => (o === next ? { ...o, section: undefined } : o)),
    ).success,
  ).toBe(false);
  expect(
    layoutSchema.safeParse(
      items.map((o) => (o === next ? { ...o, section: -1 } : o)),
    ).success,
  ).toBe(false);
});

test("repeated yard models keep separate anchors and huge batches fail safely", () => {
  const d = localDescription(
    "Two wells and 3 mango trees, 5 bedrooms and 3 kitchens.",
    emptyHome,
    "en",
  );
  expect(d.features?.filter((f) => f.kind === "well")).toHaveLength(2);
  expect(d.features?.filter((f) => f.kind === "mango")).toHaveLength(3);
  const labels = d.features!.map((f) => ({
    label: featureName(f, false),
    id: crypto.randomUUID(),
  }));
  const items = preview([], {
    type: "house",
    home: d.plan!,
    assets: d.actions,
    markers: labels,
  })!;
  expect(
    new Set(
      items
        .filter((m) => m.asset === "marker" && m.label === "Mango tree")
        .map(sectionOf),
    ).size,
  ).toBe(3);
  expect(
    localDescription("3000 bedrooms and 3000 kitchens", emptyHome, "en")
      .tooLarge,
  ).toBe(true);
});
