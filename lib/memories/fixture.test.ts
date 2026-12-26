import { expect, it } from "vitest";
import { createMemoryFixtureClient, fixtureRooms } from "./fixture";
import { readMemories } from "./load";

it("seeds distinct object identities and the agreed fictional memories", async () => {
  const client = createMemoryFixtureClient();

  expect(fixtureRooms["demo-home"]).toEqual([
    { id: "neem-1", asset: "neem" },
    { id: "bed-1", asset: "charpai" },
    { id: "bed-2", asset: "charpai" },
  ]);
  expect((await client.getMemories("demo-home", "neem-1")).questions[0].text)
    .toBe("Who planted it?");
  expect(await client.getMemories("demo-home", "bed-1")).toEqual({
    stories: [],
    questions: [],
  });
  expect((await client.getMemories("demo-home", "bed-2")).stories[0].text)
    .toContain("first hot roti");
});

it("keeps memories separate for identical assets and different rooms", async () => {
  const client = createMemoryFixtureClient();

  expect((await client.getMemories("demo-home", "bed-1")).stories).toEqual([]);
  expect((await client.getMemories("demo-home", "bed-2")).stories).toHaveLength(1);
  expect((await client.getMemories("demo-neighbors", "bed-3")).stories).toEqual([]);
  expect((await client.getMemories("demo-neighbors", "neem-2")).questions[0].text)
    .not.toBe("Who planted it?");
});

it("returns fresh copies so tests cannot mutate the fixture seed", async () => {
  const client = createMemoryFixtureClient();
  const firstRead = await client.getMemories("demo-home", "neem-1");
  firstRead.questions[0].text = "Changed local copy";

  const secondRead = await client.getMemories("demo-home", "neem-1");
  expect(secondRead.questions[0].text).toBe("Who planted it?");
  expect(secondRead).not.toBe(firstRead);
  expect(secondRead.questions).not.toBe(firstRead.questions);
});

it("keeps the shared room and object inventory immutable", () => {
  expect(Object.isFrozen(fixtureRooms)).toBe(true);
  expect(Object.isFrozen(fixtureRooms["demo-home"])).toBe(true);
  expect(Object.isFrozen(fixtureRooms["demo-home"][0])).toBe(true);
  expect(Object.isFrozen(fixtureRooms["demo-neighbors"])).toBe(true);
});

it("returns an error state for unavailable objects and can retry successfully", async () => {
  let shouldFail = true;
  const client = {
    async getMemories(roomId: string, objectId: string) {
      if (shouldFail) throw new Error("offline");
      return createMemoryFixtureClient().getMemories(roomId, objectId);
    },
  };

  expect(await readMemories(client, "demo-home", "bed-1")).toEqual({
    status: "error",
  });
  shouldFail = false;
  expect(await readMemories(client, "demo-home", "bed-1")).toEqual({
    status: "ready",
    memories: { stories: [], questions: [] },
  });
  expect(await readMemories(client, "unknown-room", "bed-1")).toEqual({
    status: "error",
  });
});
