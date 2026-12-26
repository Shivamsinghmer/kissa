import { describe, expect, it, vi } from "vitest";
import { createFixtureClient } from "./fixture";
import { getClient } from "./index";
import {
  FIXTURE_OBJECTS,
  FIXTURE_QUESTION,
  FIXTURE_ROOM_ID,
  KissaError,
} from "../contracts/rooms";

/** Await a call that must fail, and hand back the KissaError for its code. */
async function rejection(promise: Promise<unknown>) {
  try {
    await promise;
  } catch (error) {
    return error as KissaError;
  }
  throw new Error("expected the call to fail, but it resolved");
}

describe("fixture client without credentials", () => {
  it("creates an empty room, lists it and looks up objects by id", async () => {
    const client = getClient("fixture");
    const created = await client.createRoom("Nani's aangan");
    expect(created).toEqual({ id: expect.any(String), title: "Nani's aangan", revision: 0 });

    const rooms = await client.getMyRooms();
    expect(rooms.map((room) => room.id)).toContain(created.id);
    expect(rooms.find((room) => room.id === FIXTURE_ROOM_ID)?.role).toBe("host");

    const scene = await client.getScene(created.id);
    expect(scene.objects).toEqual([]);

    const demo = await client.getScene(FIXTURE_ROOM_ID);
    expect(demo.objects.map((object) => object.id)).toEqual([
      FIXTURE_OBJECTS.neem,
      FIXTURE_OBJECTS.bedOne,
      FIXTURE_OBJECTS.bedTwo,
    ]);
  });

  it("seeds the shared demo vocabulary: a question on the tree, none on the beds", async () => {
    const client = getClient("fixture");
    const neem = await client.getMemories(FIXTURE_ROOM_ID, FIXTURE_OBJECTS.neem);
    expect(neem.questions.map((question) => question.text)).toEqual([
      FIXTURE_QUESTION,
    ]);
    const bed = await client.getMemories(FIXTURE_ROOM_ID, FIXTURE_OBJECTS.bedTwo);
    expect(bed.questions).toEqual([]);
    expect(bed.stories).toEqual([]);
  });

  it("rejects an unknown object id instead of returning empty data", async () => {
    const client = getClient("fixture");
    expect((await rejection(client.getMemories(FIXTURE_ROOM_ID, "no-such-object"))).code).toBe("not_found");
  });
});

it("rejects a retry against another bed or with changed content", async () => {
  const c = createFixtureClient();
  const room = FIXTURE_ROOM_ID;
  const { bedOne, bedTwo } = FIXTURE_OBJECTS;
  const story = { text: "First bed", language: "en" as const, requestId: "story-retry" };
  const saved = await c.addStory(room, bedOne, story);
  expect(await c.addStory(room, bedOne, story)).toEqual(saved);
  await expect(c.addStory(room, bedTwo, story)).rejects.toMatchObject({ code: "invalid" });
  const q = await c.addQuestion(room, bedOne, "Who?", "en", "ask-retry");
  await expect(c.addQuestion(room, bedTwo, "Who?", "en", "ask-retry"))
    .rejects.toMatchObject({ code: "invalid" });
  await c.answerQuestion(room, q.id, "Mira", "en", "reply-retry");
  await expect(c.answerQuestion(room, q.id, "Asha", "en", "reply-retry"))
    .rejects.toMatchObject({ code: "invalid" });
});

it("keeps the question language and every reply across a retried save", async () => {
  const c = createFixtureClient();
  const room = FIXTURE_ROOM_ID;
  const bed = FIXTURE_OBJECTS.bedTwo;
  const q = await c.addQuestion(room, bed, "किसकी?", "hi", "ask1");
  await c.addQuestion(room, bed, "किसकी?", "hi", "ask1");
  await c.answerQuestion(room, q.id, "आजीची", "mr", "a1");
  await c.answerQuestion(room, q.id, "आजीची", "mr", "a1");
  await c.answerQuestion(room, q.id, "Grandma", "en", "a2");
  const result = await c.getMemories(room, bed);
  expect(result.questions).toHaveLength(1);
  expect(result.questions[0]).toMatchObject({
    language: "hi", answer: { text: "Grandma" },
    answers: [{language: "mr"}, {language: "en"}],
  });
});

it("retains receipts across operations, answer targets and deletion", async () => {
  const c = createFixtureClient();
  const room = FIXTURE_ROOM_ID;
  const bed = FIXTURE_OBJECTS.bedTwo;
  const draft = { text: "Summer", language: "en" as const, requestId: "once" };
  const saved = await c.addStory(room, bed, draft);
  await expect(c.addQuestion(room, bed, "Who?", "en", "once")).rejects.toMatchObject({ code: "invalid" });
  await c.deleteStory(room, saved.id);
  await expect(c.addStory(room, bed, draft)).rejects.toMatchObject({ code: "invalid" });
  const first = await c.addQuestion(room, bed, "Who?");
  const second = await c.addQuestion(room, bed, "Whose?");
  await c.answerQuestion(room, first.id, "Mira", "en", "one-reply");
  await expect(c.answerQuestion(room, second.id, "Mira", "en", "one-reply"))
    .rejects.toMatchObject({ code: "invalid" });
});

describe("invitations", () => {
  it("redeems a fresh invite once and refuses the second use", async () => {
    const client = createFixtureClient();
    const invite = await client.createInvite(FIXTURE_ROOM_ID);
    expect(invite.url).toContain(invite.token);
    await expect(client.joinRoom(invite.token)).resolves.toEqual({
      roomId: FIXTURE_ROOM_ID,
    });
    expect((await rejection(client.joinRoom(invite.token))).code).toBe("invite_used");
  });

  it("names each refusal with a stable code", async () => {
    const client = createFixtureClient();
    expect((await rejection(client.joinRoom("expired-token"))).code).toBe("invite_expired");
    expect((await rejection(client.joinRoom("used-token"))).code).toBe("invite_used");
    expect((await rejection(client.joinRoom("denied-token"))).code).toBe("denied");
    expect((await rejection(client.joinRoom("nope"))).code).toBe("not_found");
  });

  it("expires an invite on the clock, not on a guess", async () => {
    let clock = 1_700_000_000_000;
    const client = createFixtureClient({ now: () => clock });
    const invite = await client.createInvite(FIXTURE_ROOM_ID);
    clock += 25 * 60 * 60 * 1000;
    expect((await rejection(client.joinRoom(invite.token))).code).toBe("invite_expired");
  });
});

describe("scene approvals", () => {
  it("accepts a proposal once and never duplicates objects", async () => {
    const client = createFixtureClient();
    const scene = await client.getScene(FIXTURE_ROOM_ID);
    const proposal = await client.proposeScene(FIXTURE_ROOM_ID, scene.revision, [
      { id: FIXTURE_OBJECTS.bedOne, x: -2, z: 1 },
    ]);
    const accepted = await client.reviewProposal(FIXTURE_ROOM_ID, proposal.id, "accept");
    expect(accepted.revision).toBe(scene.revision + 1);
    expect(accepted.objects).toHaveLength(scene.objects.length);
    expect(accepted.objects.find((object) => object.id === FIXTURE_OBJECTS.bedOne)?.x).toBe(-2);

    const again = await client.reviewProposal(FIXTURE_ROOM_ID, proposal.id, "accept");
    expect(again.revision).toBe(accepted.revision);
    expect(again.objects).toHaveLength(accepted.objects.length);
  });

  it("refuses a stale base revision", async () => {
    const client = createFixtureClient();
    const scene = await client.getScene(FIXTURE_ROOM_ID);
    expect((await rejection(client.proposeScene(FIXTURE_ROOM_ID, scene.revision + 5, [
        { id: FIXTURE_OBJECTS.neem, x: 1 },
      ]))).code).toBe("stale_revision");
  });

  it("undoes to a stored revision by appending a new one", async () => {
    const client = createFixtureClient();
    const first = await client.getScene(FIXTURE_ROOM_ID);
    const proposal = await client.proposeScene(FIXTURE_ROOM_ID, first.revision, [
      { id: FIXTURE_OBJECTS.neem, z: 2 },
    ]);
    const accepted = await client.reviewProposal(FIXTURE_ROOM_ID, proposal.id, "accept");
    const undone = await client.undoScene(FIXTURE_ROOM_ID, first.revision);
    expect(undone.revision).toBe(accepted.revision + 1);
    expect(undone.objects.find((object) => object.id === FIXTURE_OBJECTS.neem)?.z).toBe(0);
  });

  it("tells subscribers about a change and stops after unsubscribe", async () => {
    const client = createFixtureClient();
    const seen: string[] = [];
    const stop = client.subscribeToRoom(FIXTURE_ROOM_ID, (event) => seen.push(event.kind));
    const scene = await client.getScene(FIXTURE_ROOM_ID);
    const proposal = await client.proposeScene(FIXTURE_ROOM_ID, scene.revision, [
      { id: FIXTURE_OBJECTS.neem, rotation: 1 },
    ]);
    await client.reviewProposal(FIXTURE_ROOM_ID, proposal.id, "accept");
    stop();
    await client.proposeScene(FIXTURE_ROOM_ID, scene.revision + 1, [
      { id: FIXTURE_OBJECTS.neem, rotation: 2 },
    ]);
    expect(seen).toEqual(["proposal", "scene"]);
  });
});

describe("memories", () => {
  it("keeps a story with its language and returns it on read", async () => {
    const client = createFixtureClient();
    const story = await client.addStory(FIXTURE_ROOM_ID, FIXTURE_OBJECTS.neem, {
      text: "Nana planted it the year the well was dug.",
      language: "en",
    });
    expect(story.id).toEqual(expect.any(String));
    const memories = await client.getMemories(FIXTURE_ROOM_ID, FIXTURE_OBJECTS.neem);
    expect(memories.stories.map((item) => item.text)).toEqual([story.text]);
    await client.deleteStory(FIXTURE_ROOM_ID, story.id);
    const after = await client.getMemories(FIXTURE_ROOM_ID, FIXTURE_OBJECTS.neem);
    expect(after.stories).toEqual([]);
  });

  it("answers a question without touching another object", async () => {
    const client = createFixtureClient();
    const [question] = (
      await client.getMemories(FIXTURE_ROOM_ID, FIXTURE_OBJECTS.neem)
    ).questions;
    const answered = await client.answerQuestion(
      FIXTURE_ROOM_ID,
      question.id,
      "Dadi says her father did.",
    );
    expect(answered.answer?.text).toBe("Dadi says her father did.");
    const beds = await client.getMemories(FIXTURE_ROOM_ID, FIXTURE_OBJECTS.bedOne);
    expect(beds.questions).toEqual([]);
  });

  it("refuses audio until private storage exists", async () => {
    const client = createFixtureClient();
    expect((await rejection(client.uploadRecording(FIXTURE_ROOM_ID, FIXTURE_OBJECTS.neem, new Blob(["x"]), true))).code).toBe("unavailable");
  });
});

describe("sign-in and failure states", () => {
  it("needs a session before any room call", async () => {
    const client = createFixtureClient({ signedIn: false });
    expect((await rejection(client.getMyRooms())).code).toBe("unauthenticated");
    expect((await rejection(client.verifyCode("nani@example.test", "000000"))).code).toBe(
      "invalid",
    );
    await expect(client.verifyCode("nani@example.test", "123456")).resolves.toEqual({
      id: expect.any(String),
      email: "nani@example.test",
    });
    await expect(client.getMyRooms()).resolves.toBeInstanceOf(Array);
  });

  it("reports a dead network as a network error, never as a save", async () => {
    const client = createFixtureClient({ offline: true });
    for (const call of [
      () => client.getMyRooms(),
      () => client.getScene(FIXTURE_ROOM_ID),
      () => client.createRoom("Anywhere"),
    ]) {
      expect((await rejection(call())).code).toBe("network");
    }
  });

  it("keeps preferences per client", async () => {
    const client = createFixtureClient();
    const updated = await client.updatePreferences({ captions: "hi" });
    expect(updated.preferences.captions).toBe("hi");
    expect(updated.preferences.interface).toBe("en");
  });
});

describe("live client without configuration", () => {
  it("refuses every call with an explicit unavailable error", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "");
    const client = getClient("live");
    expect((await rejection(client.getMyRooms())).code).toBe("unavailable");
    expect((await rejection(client.getScene(FIXTURE_ROOM_ID))).code).toBe("unavailable");
    vi.unstubAllEnvs();
  });
});
