import { it, expect } from "vitest";
import { KissaError, isKissaError } from "../contracts/rooms";
import {
  groupMemories,
  parseBody,
  questionDraftSchema,
  storyDraftSchema,
  toQuestion,
  toStory,
} from "./memories";

const story = {
  id: "s-1",
  room_id: "r-1",
  object_id: "neem-1",
  body: "नानी ने लगाया",
  language: "hi",
  audio_ref: null,
  created_at: "2026-12-25T08:00:00.000Z",
};

const question = {
  id: "q-1",
  room_id: "r-1",
  object_id: "neem-1",
  body: "Who planted it?",
  language: "en",
  created_at: "2026-12-25T08:01:00.000Z",
};

it("maps a story row to the contract shape", () => {
  expect(toStory(story)).toEqual({
    id: "s-1",
    roomId: "r-1",
    objectId: "neem-1",
    text: "नानी ने लगाया",
    language: "hi",
    audioRef: null,
    createdAt: "2026-12-25T08:00:00.000Z",
  });
});

it("keeps a private audio reference without inventing a URL", () => {
  expect(toStory({ ...story, audio_ref: "rooms/r-1/s-1.m4a" }).audioRef).toBe(
    "rooms/r-1/s-1.m4a",
  );
});

it("returns the newest answer for a question and null when unanswered", () => {
  const answers = [
    { id: "a-1", question_id: "q-1", body: "Dad", language: "en", created_at: "2026-12-25T09:00:00.000Z" },
    { id: "a-2", question_id: "q-1", body: "Nana", language: "en", created_at: "2026-12-25T10:00:00.000Z" },
  ];
  expect(toQuestion(question, [...answers].reverse()).answers?.map(a => a.id)).toEqual(["a-1", "a-2"]);
  expect(toQuestion(question, answers).language).toBe(question.language);
  expect(toQuestion(question, answers).answer?.id).toBe("a-2");
  expect(toQuestion(question, []).answer).toBeNull();
});

it("groups stories and questions for one object", () => {
  const memories = groupMemories(
    [story],
    [question],
    [{ id: "a-1", question_id: "q-1", body: "Nana", language: "hi", created_at: "2026-12-25T09:00:00.000Z" }],
  );
  expect(memories.stories).toHaveLength(1);
  expect(memories.questions[0].answer?.text).toBe("Nana");
});

it("refuses an empty story and an empty question with an invalid code", () => {
  for (const [schema, value] of [
    [storyDraftSchema, { objectId: "neem-1", text: "   ", language: "hi" }],
    [questionDraftSchema, { objectId: "neem-1", text: "" }],
    [storyDraftSchema, { objectId: "", text: "ok", language: "hi" }],
  ] as const) {
    try {
      parseBody(schema, value, "Write it first.");
      throw new Error("should have refused " + JSON.stringify(value));
    } catch (error) {
      expect(isKissaError(error, "invalid")).toBe(true);
    }
  }
});

it("trims a story and defaults a question to English", () => {
  expect(
    parseBody(storyDraftSchema, { objectId: " neem-1 ", text: " A tree ", language: "hi" }, "no").text,
  ).toBe("A tree");
  expect(
    parseBody(questionDraftSchema, { objectId: "neem-1", text: "Who?" }, "no").language,
  ).toBe("en");
});

it("throws a KissaError rather than a bare Error", () => {
  const error = new KissaError("invalid", "Write the memory first.");
  expect(isKissaError(error)).toBe(true);
});
