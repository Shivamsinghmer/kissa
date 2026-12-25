import { it, expect, vi } from "vitest";
import { isKissaError } from "../contracts/rooms";
import { captionFor, captionRequestSchema, translateCaption } from "./captions";

function storeWith(cached: string | null) {
  return {
    read: vi.fn(async () => cached),
    write: vi.fn(async () => {}),
  };
}

it("does not call the provider when the caption is already in that language", async () => {
  const translate = vi.fn(async () => "never");
  const result = await captionFor({ text: "आँगन", source: "hi", target: "hi", translate });
  expect(result).toEqual({ caption: "आँगन", language: "hi", cached: true });
  expect(translate).not.toHaveBeenCalled();
});

it("serves a cached caption for the same story version without a provider call", async () => {
  const store = storeWith("Courtyard");
  const translate = vi.fn(async () => "never");
  const result = await captionFor({
    text: "आँगन",
    source: "hi",
    target: "en",
    story: { id: "s-1", version: 1 },
    store,
    translate,
  });
  expect(result).toEqual({ caption: "Courtyard", language: "en", cached: true });
  expect(store.read).toHaveBeenCalledWith("s-1", 1, "en");
  expect(translate).not.toHaveBeenCalled();
});

it("translates on a miss and caches it against the story version", async () => {
  const store = storeWith(null);
  const translate = vi.fn(async () => "Courtyard");
  const result = await captionFor({
    text: "आँगन",
    source: "hi",
    target: "en",
    story: { id: "s-1", version: 2 },
    store,
    translate,
  });
  expect(result).toEqual({ caption: "Courtyard", language: "en", cached: false });
  expect(translate).toHaveBeenCalledWith({ text: "आँगन", source: "hi", target: "en" });
  expect(store.write).toHaveBeenCalledWith("s-1", 2, "en", "Courtyard");
});

it("calls the provider for loose text without a story", async () => {
  const translate = vi.fn(async () => "Neem tree");
  const result = await captionFor({ text: "नीम", source: "hi", target: "en", translate });
  expect(result.cached).toBe(false);
  expect(translate).toHaveBeenCalledTimes(1);
});

it("sends the provider the codes it expects and keeps the key in a header", async () => {
  const mock = vi.fn(async () => Response.json({ translated_text: "Courtyard" }));
  const caption = await translateCaption({
    text: "आँगन",
    source: "hi",
    target: "en",
    key: "fixture-only",
    fetchImpl: mock as unknown as typeof fetch,
  });
  expect(caption).toBe("Courtyard");
  const [url, init] = mock.mock.calls[0] as unknown as [string, RequestInit];
  expect(url).toBe("https://api.sarvam.ai/translate");
  const headers = init.headers as Record<string, string>;
  expect(headers["api-subscription-key"]).toBe("fixture-only");
  expect(JSON.parse(String(init.body))).toMatchObject({
    source_language_code: "hi-IN",
    target_language_code: "en-IN",
    input: "आँगन",
  });
});

it("reports a provider failure as a network error, never as a caption", async () => {
  for (const response of [new Response("nope", { status: 502 }), Response.json({})]) {
    const mock = vi.fn(async () => response);
    try {
      await translateCaption({
        text: "आँगन",
        source: "hi",
        target: "en",
        key: "k",
        fetchImpl: mock as unknown as typeof fetch,
      });
      throw new Error("should have failed");
    } catch (error) {
      expect(isKissaError(error, "network")).toBe(true);
    }
  }
});

it("accepts a story or text, and refuses neither", () => {
  expect(captionRequestSchema.safeParse({ storyId: "s-1", target: "en" }).success).toBe(true);
  expect(captionRequestSchema.safeParse({ text: "आँगन", target: "en" }).success).toBe(true);
  expect(captionRequestSchema.safeParse({ target: "en" }).success).toBe(false);
  expect(captionRequestSchema.safeParse({ storyId: "s-1", target: "fr" }).success).toBe(false);
});
