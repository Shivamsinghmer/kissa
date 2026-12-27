import { expect, it } from "vitest";
import { sceneObjectsSchema } from "../contracts/scene";
import { assets } from "../scene";
import { assetNames, loadDemo, nudge, place, placeWithMarkers, saveDemo } from "./demo";
import { makeMarker, markerLimit, markerName, suggestedName, type DemoItem } from "./markers";
import { momentLabel, moments } from "./moments";
import { defaultHome, furnished } from "./home";

it("suggests an editable short name and rejects empty or disguised labels", () => {
  expect(suggestedName("Dadi ke aangan mein ek purani silai machine thi.")).toBe("purani silai machine");
  expect(suggestedName("आँगन में एक सिलाई मशीन थी।")).toBe("सिलाई मशीन");
  expect(suggestedName("Add a sewing machine")).toBe("sewing machine");
  for (const name of [" ", "!!!", "a\u202eb", "x".repeat(49)]) {
    expect(markerName.safeParse(name).success).toBe(false);
    expect(makeMarker([], name)).toBeNull();
  }
});

it("keeps two identical names separate through furnishing, a walk and history", () => {
  const a = makeMarker([], "  रेडियो  ")!;
  const b = makeMarker([a], "रेडियो")!;
  expect(a.id).not.toBe(b.id);
  expect(a.label).toBe("रेडियो");
  const scene = placeWithMarkers(["floor", "charpai"], [a,b]);
  expect(assetNames(scene)).toEqual(["floor","charpai"]);
  expect(sceneObjectsSchema.safeParse(scene).success).toBe(false);
  expect(furnished(defaultHome, scene)).toContain(a);
  const steps = [[], [a], [a,b], scene];
  expect(momentLabel(moments(steps)[0],"en")).toContain("रेडियो");
  const values = new Map<string,string>();
  const cache = {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, raw: string) => void values.set(key,raw),
    removeItem: (key: string) => void values.delete(key),
  };
  saveDemo(cache,steps);
  expect(loadDemo(cache)).toEqual(steps);
  saveDemo(cache,[[],[a,a]]);
  expect(() => loadDemo(cache)).toThrow();
});

it("reserves separate sites, respects occupied space and blocks a bed moving through a marker", () => {
  const items: DemoItem[] = place([...assets, "charpai"]);
  for (let i = 0; i < markerLimit; i++) {
    const marker = makeMarker(items, "Vase")!;
    expect(marker).toBeTruthy();
    items.push(marker);
  }
  expect(makeMarker(items, "One more")).toBeNull();
  const bed = place(["charpai"])[0];
  expect(nudge([bed, makeMarker([bed], "Vase")!], bed.id, "right")).toBeNull();
});
