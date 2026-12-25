import { afterEach, describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { eventKind, realtimeEnabled, subscribeToRoomEvents } from "./room";

afterEach(() => vi.unstubAllEnvs());

function explodingClient() {
  const calls: string[] = [];
  const client = {
    channel(name: string) {
      calls.push(name);
      throw new Error("channel should not be created while the flag is off");
    },
  } as unknown as SupabaseClient;
  return { client, calls };
}

describe("realtime switch", () => {
  it("is off unless the flag is exactly 1", () => {
    vi.stubEnv("NEXT_PUBLIC_KISSA_REALTIME", "");
    expect(realtimeEnabled()).toBe(false);
    vi.stubEnv("NEXT_PUBLIC_KISSA_REALTIME", "true");
    expect(realtimeEnabled()).toBe(false);
    vi.stubEnv("NEXT_PUBLIC_KISSA_REALTIME", "1");
    expect(realtimeEnabled()).toBe(true);
  });

  it("returns a no-op unsubscribe and never opens a channel while off", () => {
    vi.stubEnv("NEXT_PUBLIC_KISSA_REALTIME", "0");
    const { client, calls } = explodingClient();
    const stop = subscribeToRoomEvents(client, "demo-home", () => {});
    expect(calls).toEqual([]);
    expect(() => stop()).not.toThrow();
  });

  it("maps database event kinds onto the client's kinds", () => {
    expect(eventKind("accept")).toBe("scene");
    expect(eventKind("undo")).toBe("scene");
    expect(eventKind("join")).toBe("proposal");
    expect(eventKind(null)).toBe("proposal");
  });
});
