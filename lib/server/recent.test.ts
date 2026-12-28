import { expect, it, vi } from "vitest";
import { GET } from "../../app/api/rooms/[roomId]/memories/recent/route";
import { requireCaller, requireMember, type Caller } from "./session";
import { KissaError } from "../contracts/rooms";

vi.mock("./session", () => ({
  requireCaller: vi.fn(),
  requireMember: vi.fn(),
}));
const read = () =>
  GET(new Request("http://localhost/api/rooms/demo/memories/recent"), {
    params: Promise.resolve({ roomId: "demo" }),
  });

it("blocks a nonmember before loading any story or target", async () => {
  const from = vi.fn();
  vi.mocked(requireCaller).mockResolvedValue({
    client: { from },
  } as unknown as Caller);
  vi.mocked(requireMember).mockRejectedValueOnce(
    new KissaError("denied", "Access lost"),
  );
  expect((await read()).status).toBe(403);
  expect(from).not.toHaveBeenCalled();
});

it("only searches active targets in this room and omits paths and authors", async () => {
  const items = [
    {
      object_id: "radio",
      body: "a".repeat(710),
      audio_ref: "private",
      author_id: "fictional",
    },
  ];
  const active = {
    select: vi.fn().mockReturnThis(),
    eq: vi.fn().mockResolvedValue({ data: [{ object_id: "radio" }] }),
  };
  const rows = {
    select: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    in: vi.fn().mockReturnThis(),
    order: vi.fn().mockReturnThis(),
    limit: vi.fn().mockResolvedValue({ data: items }),
  };
  const client = {
    from: (table: string) => (table === "room_scene_objects" ? active : rows),
  };
  vi.mocked(requireCaller).mockResolvedValue({ client } as unknown as Caller);
  const response = await read();
  expect(requireMember).toHaveBeenCalledWith(client, "demo");
  expect(active.eq).toHaveBeenCalledWith("room_id", "demo");
  expect(rows.eq).toHaveBeenCalledWith("room_id", "demo");
  expect(rows.in).toHaveBeenCalledWith("object_id", ["radio"]);
  expect(rows.limit).toHaveBeenCalledWith(12);
  expect(response.headers.get("cache-control")).toContain("no-store");
  expect(await response.json()).toEqual([
    { objectId: "radio", original: "a".repeat(500) },
  ]);
});
