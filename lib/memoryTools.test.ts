import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET as config, POST } from "../app/api/story-tools/route";
import { GET as connect } from "../app/api/interview/[...path]/route";
import { closest, sarvamTools } from "./sarvamTools.server";
import { coworkBrief, readQuestion, sampleResult } from "./memoryTools";
import { requireCaller } from "./server/session";

vi.mock("./server/session", () => ({ requireCaller: vi.fn() }));
const stories = [
  {
    objectId: "radio-1",
    original: "We heard the evening news.",
    speaker: "Private name",
  },
];
const fetcher = vi.fn();
function request(fields: Record<string, string | File>) {
  const form = new FormData();
  for (const [key, value] of Object.entries(fields)) form.set(key, value);
  return new Request("http://localhost/api/story-tools", {
    method: "POST",
    headers: { "Content-Length": "340" },
    body: form,
  });
}
beforeEach(() => {
  vi.stubGlobal("fetch", fetcher.mockReset());
  vi.stubEnv("KISSA_FIXTURE_MODE", "0");
  vi.stubEnv("SARVAM_API_KEY", "general-secret");
  vi.stubEnv("SARVAM_ARCHIVIST_ID", "owner-only-id");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://test.invalid");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "demo");
  for (const [name, value] of Object.entries({
    ORG_ID: "org",
    WORKSPACE_ID: "workspace",
    APP_ID: "app",
    API_KEY: "voice-secret",
  }))
    vi.stubEnv("SARVAM_VOICE_" + name, value);
  vi.mocked(requireCaller).mockImplementation(async () => ({
    userId: crypto.randomUUID(),
    client: {} as never,
  }));
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

it("keeps offline search local and handles missing stories", () => {
  expect(sampleResult("search", stories, "RADIO")).toEqual({ index: 0 });
  expect(sampleResult("search", stories, "tree")).toEqual({ index: -1 });
  expect(fetcher).not.toHaveBeenCalled();
});
it("exports only the selected quote and object and validates Cowork replies", () => {
  expect(coworkBrief(stories)).not.toContain("Private name");
  expect(readQuestion('{"story":1,"question":" What news? "}', 1)).toEqual({
    index: 0,
    text: "What news?",
  });
  for (const input of [
    "null",
    "bad json",
    '{"story":0,"question":"Why?"}',
    '{"story":2,"question":"Why?"}',
    '{"story":1,"question":" "}',
  ])
    expect(() => readQuestion(input, 1)).toThrow();
});
it("uses provider indices and rejects malformed vectors", () => {
  const row = (index: number, embedding: number[]) => ({ index, embedding });
  expect(closest([row(2, [0, 1]), row(0, [1, 0]), row(1, [0, 1])], 2)).toBe(1);
  expect(() => closest([row(0, [1]), row(0, [1, 0])], 1)).toThrow();
});
const url =
  "http://localhost/api/interview/orgs/org/workspaces/workspace/apps/app/url";
describe("connected story boundaries", () => {
  it("never exposes either key or the managed agent identifier", async () => {
    const response = config();
    expect(response.headers.get("cache-control")).toContain("no-store");
    expect(await response.text()).not.toMatch(/secret|owner-only-id/);
  });
  it("blocks live calls with credentials present in fixture mode", async () => {
    vi.stubEnv("KISSA_FIXTURE_MODE", "1");
    expect(await config().json()).toEqual({
      live: false,
      archive: false,
      interview: false,
    });
    expect((await connect(new Request(url))).status).toBe(503);
    expect((await POST(request({ tool: "search" }))).status).toBe(503);
    expect(fetcher).not.toHaveBeenCalled();
  });
  it("rejects signed-out visitors before any uploads", async () => {
    vi.mocked(requireCaller).mockRejectedValue(new Error("private"));
    expect((await connect(new Request(url))).status).toBe(401);
    expect((await POST(request({ tool: "document" }))).status).toBe(401);
    expect(fetcher).not.toHaveBeenCalled();
  });
  it("requires consent, bounded input and supported types", async () => {
    const payload = {
      tool: "search",
      stories: JSON.stringify(stories),
      query: "news",
    };
    expect((await POST(request(payload))).status).toBe(400);
    expect(
      (await POST(request({ ...payload, consent: "yes", stories: "[]" })))
        .status,
    ).toBe(400);
    expect(
      (
        await POST(
          request({
            tool: "document",
            file: new File(["x"], "file.txt"),
            consent: "yes",
          }),
        )
      ).status,
    ).toBe(400);
    const huge = request(payload);
    huge.headers.set("content-length", "5000000");
    expect((await POST(huge)).status).toBe(413);
    expect(fetcher).not.toHaveBeenCalled();
  });
  it("sends only excerpts to Token Factory", async () => {
    fetcher.mockResolvedValue(
      Response.json({
        data: [
          { index: 0, embedding: [1] },
          { index: 1, embedding: [1] },
        ],
      }),
    );
    const response = await POST(
      request({
        tool: "search",
        consent: "yes",
        stories: JSON.stringify(stories),
        query: "news",
      }),
    );
    expect(await response.json()).toEqual({ index: 0 });
    expect(fetcher.mock.calls[0][1].body).not.toContain("Private name");
  });
  it("preserves a degraded Dictate transcript without exposing filenames", async () => {
    fetcher.mockResolvedValue(
      Response.json({
        transcript: "Original words",
        text: "Original words",
        degraded: true,
      }),
    );
    const file = new File(["audio"], "my.name", { type: "audio/wav" });
    const res = await POST(request({ tool: "dictate", consent: "yes", file }));
    expect(await res.json()).toMatchObject({
      degraded: true,
      raw: "Original words",
    });
    expect(fetcher.mock.calls[0][1].body.get("file").name).toBe("memory.wav");
  });
  it("rejects an unexpected upload host before forwarding audio", async () => {
    fetcher.mockResolvedValue(
      Response.json({
        data: { job_id: "123", upload_url: "https://other.invalid/upload" },
      }),
    );
    await expect(
      sarvamTools("test", new AbortController().signal).dub(
        new File(["audio"], "x.wav"),
        "en",
      ),
    ).rejects.toThrow();
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
  it("limits the browser to the configured interview and a secure socket", async () => {
    expect(
      (await connect(new Request(url.replace("app/url", "other/url")))).status,
    ).toBe(404);
    fetcher.mockResolvedValueOnce(
      Response.json({ url: "ws://bad.invalid", reference_id: "abc" }),
    );
    expect((await connect(new Request(url))).status).toBe(502);
    fetcher.mockResolvedValueOnce(
      Response.json({ url: "wss://voice.invalid", reference_id: "abc" }),
    );
    expect((await connect(new Request(url))).status).toBe(200);
    expect(fetcher).toHaveBeenCalledTimes(2);
  });
  it("does not echo upstream errors", async () => {
    fetcher.mockResolvedValue(
      new Response("private upstream data", { status: 429 }),
    );
    const res = await POST(
      request({
        tool: "search",
        consent: "yes",
        stories: JSON.stringify(stories),
        query: "news",
      }),
    );
    expect(res.status).toBe(429);
    expect(await res.text()).not.toContain("private");
  });
});
