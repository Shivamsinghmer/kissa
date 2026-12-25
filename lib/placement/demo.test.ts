import { createFixtureClient } from "../client/fixture";
import { FIXTURE_ROOM_ID } from "../contracts/rooms";
import { expect, it } from "vitest";
import {
  appendStep,
  bedCommand,
  assetNames,
  loadDemo,
  nudge,
  place,
  saveDemo,
} from "./demo";
import { fixture, propose } from "../scene";

it("asks which bed before moving and respects negation", () => {
  expect(bedCommand("move the charpai")).toEqual({});
  expect(bedCommand("चारपाई दाएँ खिसकाओ")).toEqual({ direction: "right" });
  expect(bedCommand("shift the bed left")).toEqual({ direction: "left" });
  expect(bedCommand("don't move the bed")).toBeNull();
  expect(bedCommand("चारपाई दाएँ खिसकाना मत")).toBeNull();
  expect(bedCommand("चारपाई दाएँ खिसकाना मत।")).toBeNull();
  expect(bedCommand("remove the charpai")).toBeNull();
});

const prompts = [
  "Ek bada aangan tha",
  "तीन दीवारें",
  "Neem + two charpais",
  "Radio",
];
const legacy = [
  [],
  ["floor"],
  ["floor", "back", "left", "right"],
  ["floor", "back", "left", "right", "neem", "charpai", "charpai"],
  ["floor", "back", "left", "right", "neem", "charpai", "charpai", "radio"],
];
function cacheFor(value: unknown) {
  const store = new Map([["kissa:demo:v1", JSON.stringify(value)]]);
  return {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, data: string) => store.set(key, data),
    removeItem: (key: string) => store.delete(key),
  };
}

it("upgrades the four-prompt history, preserving every undo step", () => {
  const cache = cacheFor(legacy);
  const steps = loadDemo(cache);
  expect(steps.map(assetNames)).toEqual(legacy);
  expect(cache.getItem("kissa:demo:v1")).toBeNull();
  expect(loadDemo(cache)).toEqual(steps);
  prompts.forEach((text, i) => {
    const assets = propose(assetNames(steps[i]), fixture(text));
    expect(place(assets, steps[i])).toEqual(steps[i + 1]);
  });
  expect(steps[3].slice(-2)).toMatchObject([
    { id: "bed-1", z: 0 },
    { id: "bed-2", z: 1.75 },
  ]);
  saveDemo(cache, [[]]);
  expect(loadDemo(cache)).toEqual([[]]);
});

it("migrates the narrated courtyard and its first edit from v1", () => {
  const initial = ["floor", "neem", "charpai", "charpai", "radio"];
  const frames = [initial, [...initial, "back"]];
  const cache = cacheFor(frames);
  expect(loadDemo(cache).map(assetNames)).toEqual(frames);
  expect(loadDemo(cache).map(assetNames)).toEqual(frames);
});
it("reads v1 despite quota errors and refuses malformed snapshots", () => {
  const cache = cacheFor(legacy);
  expect(
    loadDemo({
      ...cache,
      setItem() {
        throw Error("quota");
      },
    }).map(assetNames),
  ).toEqual(legacy);
  expect(cache.getItem("kissa:demo:v1")).toBeTruthy();
  expect(() => loadDemo(cacheFor([[], ["radio", "radio"]]))).toThrow();
  const [bed] = place(["charpai"]);
  cache.setItem("kissa:demo:v2", JSON.stringify([[], [bed, bed]]));
  expect(() => loadDemo(cache)).toThrow();
});

it("moves only the selected bed and keeps its ID through floor insertion, save and undo", () => {
  const beds = place(["charpai", "charpai"]);
  const preview = nudge(beds, "bed-2", "right")!;
  expect(preview[0]).toBe(beds[0]);
  expect(preview[1]).toMatchObject({ id: "bed-2", x: -1.25 });
  expect(beds[1].x).toBe(-1.5);
  const more = place(propose(assetNames(preview), ["back"]), preview);
  expect(more[2]).toBe(preview[1]);
  const cache = cacheFor([[]]);
  saveDemo(cache, [[], beds, preview, more]);
  expect(loadDemo(cache).slice(0, -1).at(-1)).toEqual(preview);
  expect(loadDemo(cache).slice(0, -2).at(-1)).toEqual(beds);
});
it("blocks intersections and retains the most recent 31 undo steps", () => {
  const beds = place(["charpai", "charpai"]);
  expect(nudge(beds, "neem-1", "right")).toBeNull();
  expect(nudge([beds[0], { ...beds[1], z: 1 }], "bed-1", "forward")).toBeNull();
  expect(nudge([{ ...beds[0], x: -2.75 }], "bed-1", "left")).toBeNull();
  const history = Array.from({ length: 32 }, () => beds);
  const latest = nudge(beds, "bed-2", "left")!;
  expect(appendStep(history, latest)).toEqual([...history.slice(1), latest]);
});

it("uses the room client's IDs for the neem and both charpais", async () => {
  const { objects } = await createFixtureClient().getScene(FIXTURE_ROOM_ID);
  const demo = place(fixture("Neem + two charpais"));
  expect(demo).toHaveLength(3);
  for (const { id, asset } of demo) {
    expect(objects).toContainEqual(expect.objectContaining({ id, asset }));
  }
});
it("places new props around previously moved beds without mutating history", () => {
  const bed = { ...place(["charpai"])[0], x: 1, z: -0.5 };
  const next = place(["charpai", "matka"], [bed]);
  expect(next[0]).toBe(bed);
  expect(next[1].z).not.toBe(-0.47);
  expect(place(["charpai", "matka", "radio"], next)[1]).toBe(next[1]);
});
it("restores a furnished courtyard including two independently selectable beds", () => {
  const scene = fixture(
    "courtyard, three walls, neem, two charpais, radio, matka, tulsi, hand pump, storage chest, cane chair, lantern, brass tea set",
  );
  expect(scene).toHaveLength(15);
  expect(fixture("बेंत की कुर्सी, लालटेन, चाय का सेट")).toEqual([
    "chair",
    "lantern",
    "tea",
  ]);
  expect(fixture("chair")).toEqual(["chair"]);
  expect(fixture("chai")).toEqual(["tea"]);
  expect(fixture("मटका, तुलसी, हैंडपंप, संदूक")).toEqual([
    "matka",
    "tulsi",
    "pump",
    "trunk",
  ]);
  const cache = cacheFor([[]]);
  const next = place(scene);
  saveDemo(cache, [[], next]);
  expect(loadDemo(cache).at(-1)).toEqual(next);
  expect(propose(scene, fixture("Radio and two beds"))).toEqual(scene);
});

it("blocks movement only for present obstacles, including a tree", () => {
  const [bed, tree] = place(["charpai", "neem"]);
  expect(nudge([{ ...bed, z: 0.75 }], bed.id, "forward")?.[0].z).toBe(1);
  const back = { ...bed, z: -1 };
  expect(nudge([back], bed.id, "back")).toBeTruthy();
  expect(nudge([back, tree], bed.id, "back")).toBeNull();
});
