/**
 * Invitation tokens: the link holds a random secret, the database holds only
 * its SHA-256 digest, so a leaked table row cannot be turned back into a link.
 */
import { createHash, randomBytes } from "node:crypto";

export const INVITE_BYTES = 32;
export const INVITE_HOURS = 24;

export function newInviteToken() {
  return randomBytes(INVITE_BYTES).toString("base64url");
}

export function digestToken(token: string) {
  return createHash("sha256").update(token, "utf8").digest("hex");
}

export function inviteUrl(origin: string, token: string) {
  const base = origin.replace(/\/+$/, "");
  return `${base}/join/${token}`;
}

export function expiresAt(hours = INVITE_HOURS, now = Date.now()) {
  return new Date(now + hours * 60 * 60 * 1000).toISOString();
}
