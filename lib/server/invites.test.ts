import { describe, expect, it } from "vitest";
import { digestToken, expiresAt, inviteUrl, newInviteToken } from "./invites";

describe("invitation tokens", () => {
  it("makes a long random secret that never equals the stored digest", () => {
    const token = newInviteToken();
    expect(token.length).toBeGreaterThanOrEqual(40);
    expect(token).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(digestToken(token)).not.toBe(token);
    expect(newInviteToken()).not.toBe(token);
  });

  it("digests deterministically to 64 hex characters", () => {
    expect(digestToken("abc")).toBe(digestToken("abc"));
    expect(digestToken("abc")).toMatch(/^[0-9a-f]{64}$/);
    expect(digestToken("abc")).not.toBe(digestToken("abd"));
  });

  it("builds a join link without doubling the slash", () => {
    expect(inviteUrl("http://127.0.0.1:3000/", "tok")).toBe(
      "http://127.0.0.1:3000/join/tok",
    );
  });

  it("expires after the requested hours", () => {
    const now = Date.UTC(2026, 11, 25, 8, 0, 0);
    expect(expiresAt(24, now)).toBe("2026-12-26T08:00:00.000Z");
    expect(expiresAt(1, now)).toBe("2026-12-25T09:00:00.000Z");
  });
});
