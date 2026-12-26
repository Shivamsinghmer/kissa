import { afterEach, expect, it, vi } from "vitest";
import { createLiveClient } from "./kissa";
import { KissaError } from "../contracts/rooms";

afterEach(() => vi.unstubAllEnvs());

it("does not create a Supabase client at import time", () => {
  const client = createLiveClient();
  expect(client.mode).toBe("live");
});

it("keeps layout writes unavailable until the migration is enabled", async () => {
  vi.stubEnv("NEXT_PUBLIC_KISSA_SHARED_LAYOUTS", "0");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "public-anon-key");
  const client = createLiveClient();
  for (const call of [
    () => client.proposeScene("room-1", 0, []),
    () => client.reviewProposal("room-1", "proposal-1", "accept"),
    () => client.undoScene("room-1", 1),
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

it("requires a session before private reads, invitations or edits", async () => {
  vi.stubEnv("NEXT_PUBLIC_KISSA_SHARED_LAYOUTS", "1");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "public-anon-key");
  const client = createLiveClient();
  for (const call of [
    () => client.createInvite("room-1"),
    () => client.joinRoom("fictional"),
    () => client.getScene("room-1"),
    () => client.proposeScene("room-1", 0, []),
    () => client.getMemories("room-1", "neem-1"),
    () => client.getPlaybackUrl("room-1", "story-1"),
    () => client.uploadRecording("room-1", "neem-1", new Blob(), true),
  ]) {
    let code = "";
    try {
      await call();
    } catch (error) {
      code = error instanceof KissaError ? error.code : "not-a-kissa-error";
    }
    expect(code).toBe("unauthenticated");
  }
});
