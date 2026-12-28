import { expect, it } from "vitest";
import { summarizeHomes } from "./homeOverview";

it("limits highlights to active objects in the same home and strips private fields", () => {
  const room = { room_id: "one" };
  const item = { ...room, object_id: "tree", x: 1, z: 2, asset: "neem" };
  const event = {
    ...room,
    object_id: "tree",
    kind: "story" as const,
    id: "a",
    created_at: "2026-01-01",
    body: "private",
  };
  const result = summarizeHomes(
    ["one"],
    [room, room],
    [item],
    [
      event,
      { ...event, id: "b", created_at: "2026-01-02" },
      { ...event, kind: "reply", room_id: "two" },
      { ...event, kind: "question", object_id: "gone" },
    ],
  );
  expect(result.one.people).toBe(2);
  expect(result.one.events).toEqual([
    { kind: "story", object: "tree", id: "b" },
  ]);
  expect(JSON.stringify(result)).not.toContain("private");
});
