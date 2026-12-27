import { it, expect } from "vitest";
import { describeChanges } from "./catalogue";
import { languages } from "./languages";
import { roomText } from "../components/studio/roomText";
import labels from "../messages/studio/room.json";

it("keeps editor choices distinct in every room catalogue", () => {
  expect(Object.keys(labels).sort()).toEqual(
    languages.filter((code) => !["en", "hi"].includes(code)).sort(),
  );
  for (const [code, messages] of Object.entries(labels)) {
    expect(Object.keys(messages)).toEqual(Object.keys(labels.bn));
    for (const value of Object.values(messages)) expect(value.trim()).toBeTruthy();
    for (const group of [
      ["Doorway", "Window", "Kitchen entrance", "Close opening"],
      ["Left", "Right", "Back", "Forward"],
      ["Keep changes", "Discard", "Approve"],
      ["Left wall", "Right wall", "Back wall"],
      ["Width", "Depth"],
    ]) {
      const words = group.map((key) => roomText(code, key, ""));
      expect(new Set(words).size, code + " " + group[0]).toBe(group.length);
    }
    expect(roomText(code, "Missing label", "")).toBe("Missing label");
  }
});
it("counts only new beds in a Hindi preview", () => {
  expect(describeChanges(["charpai"], ["charpai", "charpai"], "hi")).toBe(
    "चारपाई",
  );
  expect(describeChanges([], ["charpai", "charpai"], "en")).toBe("Charpai × 2");
});
