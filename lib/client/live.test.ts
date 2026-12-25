import { afterEach, expect, it, vi } from "vitest";
import { createLiveClient } from "./kissa";
import { KissaError } from "../contracts/rooms";

afterEach(() => vi.unstubAllEnvs());

it("does not create a Supabase client at import time", () => {
  const client = createLiveClient();
  expect(client.mode).toBe("live");
});

it("fails with unavailable, not empty data, when routes are missing", async () => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "public-anon-key");
  const client = createLiveClient();
  for (const call of [
    () => client.createInvite("room-1"),
    () => client.proposeScene("room-1", 0, []),
    () => client.uploadRecording("room-1", "neem-1", new Blob(), true),
  ]) {
    let code = "";
    try {
      await call();
    } catch (error) {
      code = error instanceof KissaError ? error.code : "not-a-kissa-error";
    }
    expect(code).toBe("unavailable");
  }
});

it("asks for a session before reading memories instead of showing an empty room", async () => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "public-anon-key");
  const client = createLiveClient();
  let code = "";
  try {
    await client.getMemories("room-1", "neem-1");
  } catch (error) {
    code = error instanceof KissaError ? error.code : "not-a-kissa-error";
  }
  expect(code).toBe("unauthenticated");
});
