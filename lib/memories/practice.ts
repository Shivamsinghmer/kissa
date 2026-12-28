import type { KissaClient, Question, Story } from "../contracts/rooms";
import { familyTargets } from "../placement/family";
import { layoutKey, roomStore } from "../placement/roomStore";
import { createMemoryFixtureClient } from "./fixture";
import type { MemoryPanelClient, ObjectMemories } from "./types";

// A practice panel only sees its confirmed object. Recheck membership and
// layout inside the editor's lock so undo cannot race a submitted story.
export function practiceMemories(
  room: string,
  object: string,
  entry: Pick<KissaClient, "getMyRooms">,
): MemoryPanelClient {
  const key = layoutKey(room);
  const storageKey = "kissa:memories:v1:" + room + ":" + object;
  const sample = room === "demo-home" ? createMemoryFixtureClient() : null;
  async function read(roomId: string, objectId: string): Promise<ObjectMemories> {
    if (roomId !== room || objectId !== object ||
        (!sample && !(await entry.getMyRooms()).some((r) => r.id === room)))
      throw Error("Place unavailable");
    const scene = roomStore(localStorage, key).getScene();
    const saved = familyTargets(scene.objects).find(o => o.id === object);
    if (!saved)
      throw Error("Select a saved object");
    const raw = localStorage.getItem(storageKey);
    if (raw) return JSON.parse(raw);
    // A user-created marker has no seeded memories. Its own ID scopes future saves.
    return sample && ["neem-1", "bed-1", "bed-2"].includes(saved.id)
      ? sample.getMemories(room, object)
      : { stories: [], questions: [] };
  }
  async function write<T>(roomId: string, objectId: string, update: (m: ObjectMemories) => T): Promise<T> {
    return navigator.locks.request<Promise<T>>(key, async () => {
      const data = await read(roomId, objectId);
      const result = update(data);
      localStorage.setItem(storageKey, JSON.stringify(data));
      return result;
    });
  }
  if (typeof navigator === "undefined" || !navigator.locks) return { getMemories: read };
  return {
      getMemories: read,
      addStory: (roomId, objectId, draft) => write(roomId, objectId, (m) => {
        const story: Story = { ...draft, roomId, objectId, id: draft.requestId ?? crypto.randomUUID(),
          audioRef: null, createdAt: new Date().toISOString() };
        const existing = m.stories.find((s) => s.id === story.id);
        if (existing) return existing;
        m.stories.push(story);
        return story;
      }),
      addQuestion: (roomId, objectId, text, language = "en", id: string = crypto.randomUUID()) =>
        write(roomId, objectId, (m) => {
          const q: Question = { id, roomId, objectId, text, language, answer: null, answers: [],
            createdAt: new Date().toISOString() };
          const existing = m.questions.find((item) => item.id === id);
          if (existing) return existing;
          m.questions.push(q);
          return q;
        }),
      answerQuestion: (roomId, questionId, text, language = "en", id: string = crypto.randomUUID()) =>
        write(roomId, object, (m) => {
          const q = m.questions.find((item) => item.id === questionId);
          if (!q) throw Error("Question unavailable");
          const history = q.answers ?? (q.answer ? [q.answer] : []);
          if (history.some((a) => a.id === id)) return q;
          q.answer = { id, questionId, text, language, createdAt: new Date().toISOString() };
          q.answers = [...history, q.answer];
          return q;
        }),
  };
}
