import { afterEach, expect, it, vi } from "vitest";
import { createLiveClient } from "../client/kissa";
import { readMemories } from "./load";

vi.mock("@supabase/supabase-js", () => ({
  createClient: () => ({
    auth: { getSession: async () => ({ data: { session: { access_token: "fixture" } } }) },
  }),
}));

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

it("cancels the actual live memory fetch at the read deadline", async () => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "fixture");
  const started = Promise.withResolvers<AbortSignal>();
  vi.stubGlobal("fetch", (_url: string, options: RequestInit) => {
    const signal = options.signal!;
    started.resolve(signal);
    return new Promise<Response>((_, reject) => {
      signal.addEventListener("abort", () => reject(signal.reason), { once: true });
    });
  });
  vi.useFakeTimers();
  const read = readMemories(createLiveClient(), "room", "neem");
  const signal = await started.promise;
  expect(signal.aborted).toBe(false);
  await vi.advanceTimersByTimeAsync(12_000);
  expect(signal.aborted).toBe(true);
  expect(await read).toEqual({ status: "error" });
});

it("clears the deadline after a successful read", async () => {
  vi.useFakeTimers();
  const memories = { stories: [], questions: [] };
  const result = await readMemories({ getMemories: async () => memories }, "room", "neem");
  expect(result).toEqual({ status: "ready", memories });
  expect(vi.getTimerCount()).toBe(0);
});
