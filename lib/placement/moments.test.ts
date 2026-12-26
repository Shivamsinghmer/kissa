import { expect, it } from "vitest";
import { momentLabel, moments } from "./moments";
import { appendStep, loadNotes, place, saveNotes } from "./demo";
import type { PlacedObject } from "../contracts/scene";

const start: PlacedObject[] = [];
const courtyard = place(["floor", "back", "left", "right"], start);
const withTree = place(["floor", "back", "left", "right", "neem"], courtyard);
const withBeds = place(
  ["floor", "back", "left", "right", "neem", "charpai", "charpai"],
  withTree,
);

it("reads the room's history as the moments that changed it", () => {
  const steps = [start, courtyard, withTree, withBeds];
  const found = moments(steps, ["", "Ek bada aangan tha", "Neem ke ped ke neeche", ""]);

  expect(found.map((m) => m.at)).toEqual([1, 2, 3]);
  expect(found[0].added).toEqual(["floor", "back", "left", "right"]);
  expect(found[0].removed).toEqual([]);
  expect(found[1].added).toEqual(["neem"]);
  expect(found[2].added).toEqual(["charpai", "charpai"]);
  // The person's own words ride with the moment they made.
  expect(found[1].note).toBe("Neem ke ped ke neeche");
  expect(found[2].note).toBe("");
});

it("keeps the moment a step only removed something", () => {
  const bare = place(["floor"], start);
  const found = moments([start, withTree, bare]);
  expect(found).toHaveLength(2);
  expect(found[1].added).toEqual([]);
  expect(found[1].removed).toEqual(["back", "left", "right", "neem"]);
  expect(momentLabel(found[1], "en")).toMatch(/^Removed the /);
});

it("drops steps that changed nothing so the list stays a list of moments", () => {
  const steps = [start, courtyard, courtyard, withTree];
  expect(moments(steps).map((m) => m.at)).toEqual([1, 3]);
  expect(moments(appendStep([start], courtyard)).map((m) => m.at)).toEqual([1]);
});

it("names what appeared in the language being read", () => {
  const found = moments([start, courtyard, withBeds]);
  expect(momentLabel(found[0], "en")).toBe("Courtyard, Back wall, Left wall, Right wall");
  const beds = moments([start, withBeds]).at(0)!;
  expect(momentLabel(beds, "en")).toContain("Charpai × 2");
  expect(momentLabel(beds, "hi")).toContain("× 2");
});

it("says what a moment both added and took away", () => {
  const swapped = place(["floor", "radio"], courtyard);
  const found = moments([start, courtyard, swapped]);
  const label = momentLabel(found[1], "en");
  expect(label).toContain("Radio");
  expect(label).toContain("removed the");
});

it("keeps the sentences beside the history, in their own cache key", () => {
  const store = new Map<string, string>();
  const cache = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
  };
  saveNotes(cache, ["", "Ek bada aangan tha", "Neem ke ped ke neeche"]);
  expect(loadNotes(cache)).toEqual([
    "",
    "Ek bada aangan tha",
    "Neem ke ped ke neeche",
  ]);
  saveNotes(cache, [""]);
  expect(loadNotes(cache)).toEqual([]);
  cache.setItem("kissa:demo:notes:v1", "not json");
  expect(loadNotes(cache)).toEqual([]);
});
