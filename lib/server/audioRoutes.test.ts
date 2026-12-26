import { GET as read } from "../../app/api/rooms/[roomId]/memories/route";
import { afterEach, expect, it, vi } from "vitest";
import { GET as playback } from "../../app/api/rooms/[roomId]/audio/[storyId]/url/route";
import { POST as cleanup } from "../../app/api/rooms/[roomId]/audio/cleanup/route";

const auth = vi.hoisted(() => ({ requireCaller: vi.fn(), requireMember: vi.fn() }));
vi.mock("./session", () => auth);
afterEach(() => {
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});
const context = { params: Promise.resolve({ roomId: "test-room", storyId: "test-story" }) };
const request = new Request("https://example.invalid");
const path = "rooms/test-room/test-audio.m4a";

it.each([false, null, undefined])("requires positive consent before signing audio (%s)", async (data) => {
  vi.stubEnv("KISSA_AUDIO", "1");
  const sign = vi.fn();
  const query = { eq: () => query, maybeSingle: async () => ({data: { audio_ref: path }}) };
  const rpc = vi.fn().mockResolvedValue({ data });
  auth.requireCaller.mockResolvedValue({ client: {
    from: () => ({select: () => query}), rpc,
    storage: {from: () => ({createSignedUrl: sign})},
  } });
  const response = await playback(request, context);
  expect(response.status).toBe(404);
  expect(rpc).toHaveBeenCalledWith("kissa_recording_available", {
    p_room: "test-room", p_story: "test-story", p_path: path,
  });
  expect(sign).not.toHaveBeenCalled();
});

it("marks only files confirmed removed by storage", async () => {
  vi.stubEnv("KISSA_AUDIO", "1");
  const rpc = vi.fn().mockResolvedValueOnce({data: [path, path+"2"].map((storage_path) => ({
    storage_path, created_at: "2001-01-01", id: storage_path,
  }))}).mockResolvedValueOnce({data: true});
  auth.requireCaller.mockResolvedValue({client: {
    rpc, storage: {from: () => ({remove: async () => ({ data: [{name: path}] })})},
  }});
  const result = await cleanup(request, context);
  expect(await result.json()).toEqual({removed: 1, pending: 1});
  expect(rpc).toHaveBeenCalledTimes(2);
  expect(rpc).toHaveBeenLastCalledWith("kissa_mark_audio_deleted", { p_path: path });
});

it.each(["off", "unavailable", "guest", "granted"])("reads member-specific recording controls with audio %s", async (mode) => {
  vi.stubEnv("KISSA_AUDIO", mode === "off" ? "0" : "1");
  const rpc = vi.fn().mockResolvedValue(mode === "unavailable"
    ? { error: "unavailable" } : { data: mode === "granted" });
  const rows = ["speaker", "other"].map((author_id, index) => ({
    id: String(index), author_id, room_id: "test-room", object_id: "bed",
    body: "A memory", language: "hi", created_at: "2026-12-26",
    audio_ref: index ? "withdrawn" : path,
  }));
  const from = (table: string) => {
    const query = {
      select: () => query, eq: () => query, is: () => query,
      data: [{ storage_path: path }],
      order: async () => ({ data: table === "room_stories" ? rows : [] }),
    };
    return query;
  };
  auth.requireCaller.mockResolvedValue({ userId: "speaker", client: { from, rpc } });
  const response = await read(new Request("https://example.invalid/?objectId=bed"), context);
  expect(response.status).toBe(200);
  expect(response.headers.get("cache-control")).toContain("no-store");
  const payload = await response.json();
  const enabled = mode === "guest" || mode === "granted";
  expect(payload.audio).toEqual(enabled ? { consent: mode === "granted" } : undefined);
  expect(payload.stories[0]).toMatchObject({ isMine: true, audioRef: enabled ? path : null });
  expect(payload.stories[1]).toMatchObject({ isMine: false, audioRef: null, text: "A memory" });
  expect(JSON.stringify(payload)).not.toContain("author_id");
  if (mode === "off") expect(rpc).not.toHaveBeenCalled();
  else expect(rpc).toHaveBeenCalledWith("kissa_has_audio_consent", { p_room: "test-room" });
});
