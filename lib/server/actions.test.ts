import { it, expect } from "vitest";
import { contextualActions } from "./actions";

const base = {
  objectId: "neem-1",
  objectKnown: true,
  callerId: "user-a",
};

it("offers only writing controls on an object with no memories yet", () => {
  const result = contextualActions({ ...base, stories: [], questions: [] });
  expect(result.actions).toEqual(["add_story", "ask_question"]);
  expect(result.openQuestionId).toBeNull();
  expect(result.deletableStoryIds).toEqual([]);
});

it("offers deletion only for the caller's own memory", () => {
  const result = contextualActions({
    ...base,
    stories: [
      { id: "s-mine", authorId: "user-a", audioRef: null },
      { id: "s-theirs", authorId: "user-b", audioRef: null },
    ],
    questions: [],
  });
  expect(result.deletableStoryIds).toEqual(["s-mine"]);
  expect(result.actions).toContain("delete_story");
  expect(result.actions).toContain("translate");
});

it("offers answering while a question is open and stops once it is answered", () => {
  const open = contextualActions({
    ...base,
    stories: [],
    questions: [{ id: "q-1", answered: false }],
  });
  expect(open.actions).toContain("answer_question");
  expect(open.openQuestionId).toBe("q-1");

  const answered = contextualActions({
    ...base,
    stories: [],
    questions: [{ id: "q-1", answered: true }],
  });
  expect(answered.actions).not.toContain("answer_question");
  expect(answered.openQuestionId).toBeNull();
});

it("offers listening only when a recording exists", () => {
  const silent = contextualActions({ ...base, stories: [{ id: "s-1", authorId: "user-b", audioRef: null }], questions: [] });
  expect(silent.actions).not.toContain("listen");
  const recorded = contextualActions({ ...base, stories: [{ id: "s-1", authorId: "user-b", audioRef: "rooms/r/s-1.m4a" }], questions: [] });
  expect(recorded.actions).toContain("listen");
});

it("says when the object could not be checked against the object table", () => {
  expect(contextualActions({ ...base, objectKnown: false, stories: [], questions: [] }).checkedAgainst).toBe("legacy_scene");
  expect(contextualActions({ ...base, stories: [], questions: [] }).checkedAgainst).toBe("objects");
});
