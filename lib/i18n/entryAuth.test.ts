import { expect, it, vi } from "vitest";
import { entryClient } from "./entryClient";
import type { SessionUser } from "../contracts/rooms";

// Exercise the real browser adapter and Supabase SDK without sending email.
it("distinguishes an OTP host from an anonymous guest and clears both sessions", async () => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://entry.example.invalid");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "fixture-key");
  const email = "host@example.invalid";
  const calls: string[] = [];
  vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
    const path = new URL(url).pathname;
    calls.push(path);
    if (path === "/auth/v1/otp") return Response.json({});
    if (path === "/auth/v1/logout") return new Response(null, { status: 204 });
    const guest = path === "/auth/v1/signup";
    if (!guest && (path !== "/auth/v1/verify" ||
        JSON.parse(String(init.body)).token !== "123456"))
      return Response.json({ message: "Invalid code" }, { status: 400 });
    return Response.json({
      access_token: "fixture-access", refresh_token: "fixture-refresh",
      token_type: "bearer", expires_in: 3600,
      user: guest ? { id: "visitor", is_anonymous: true } : { id: "host", email },
    });
  });
  const api = entryClient(true);
  const session = vi.fn<(user: SessionUser | null) => void>();
  const stop = api.client.onSessionChange(session);
  try {
    await vi.waitFor(() => expect(session).toHaveBeenLastCalledWith(null));
    await api.client.requestSignIn(email);
    await expect(api.client.verifyCode(email, "000000")).rejects.toThrow();
    expect(session).toHaveBeenLastCalledWith(null);
    await api.client.verifyCode(email, "123456");
    expect(session).toHaveBeenLastCalledWith({ id: "host", email });
    await api.client.signOut();
    expect(session).toHaveBeenLastCalledWith(null);
    await api.guest();
    expect(session).toHaveBeenLastCalledWith({ id: "visitor", email: null });
    expect(api.canCreate(session.mock.lastCall?.[0])).toBe(false);
    await api.client.signOut();
    expect(session).toHaveBeenLastCalledWith(null);
    expect(calls).toContain("/auth/v1/otp");
  } finally {
    stop();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  }
});
