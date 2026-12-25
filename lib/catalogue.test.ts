import { it, expect } from "vitest";
import { describeChanges } from "./catalogue";
it("counts only new beds in a Hindi preview", () => {
  expect(describeChanges(["charpai"], ["charpai", "charpai"], "hi")).toBe(
    "चारपाई",
  );
  expect(describeChanges([], ["charpai", "charpai"], "en")).toBe("Charpai × 2");
});
