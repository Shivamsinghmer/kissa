import { getClient } from "../client";
import type {
  MemoryPanelClient,
  MemorySceneObject,
  ObjectMemories,
  Story,
} from "./types";

export const fixtureRooms: Readonly<
  Record<string, readonly MemorySceneObject[]>
> = Object.freeze({
  "demo-home": Object.freeze([
    Object.freeze({ id: "neem-1", asset: "neem" }),
    Object.freeze({ id: "bed-1", asset: "charpai" }),
    Object.freeze({ id: "bed-2", asset: "charpai" }),
  ]),
  "demo-neighbors": Object.freeze([
    Object.freeze({ id: "neem-2", asset: "neem" }),
    Object.freeze({ id: "bed-3", asset: "charpai" }),
  ]),
});

const firstHotRoti: Story = Object.freeze({
  id: "story-bed-2",
  roomId: "demo-home",
  objectId: "bed-2",
  text:
    "Dadaji said he slept here for the breeze. Really, he wanted the first hot roti from the kitchen.",
  language: "en",
  audioRef: null,
  createdAt: "2026-12-25T12:00:00.000Z",
});

const neighborMemories: Readonly<Record<string, ObjectMemories>> = {
  "demo-neighbors:neem-2": {
    stories: [],
    questions: [
      {
        id: "question-neem-2",
        roomId: "demo-neighbors",
        objectId: "neem-2",
        text: "When did this tree first give shade?",
        answer: null,
        createdAt: "2026-12-25T12:00:00.000Z",
      },
    ],
  },
  "demo-neighbors:bed-3": { stories: [], questions: [] },
};

function copyMemories(memories: ObjectMemories): ObjectMemories {
  return {
    stories: memories.stories.map((story) => ({ ...story })),
    questions: memories.questions.map((question) => ({
      ...question,
      answer: question.answer ? { ...question.answer } : null,
    })),
  };
}

export function createMemoryFixtureClient(): MemoryPanelClient {
  const sharedClient = getClient("fixture");

  return {
    async getMemories(roomId, objectId) {
      if (roomId === "demo-home") {
        const memories = await sharedClient.getMemories(roomId, objectId);
        if (objectId !== "bed-2") return copyMemories(memories);
        const stories = memories.stories.some(
          (story) => story.id === firstHotRoti.id,
        )
          ? memories.stories
          : [...memories.stories, firstHotRoti];
        return copyMemories({ ...memories, stories });
      }

      const memories = neighborMemories[`${roomId}:${objectId}`];
      if (!memories) throw new Error("Memories are unavailable for this object.");
      return copyMemories(memories);
    },
  };
}
