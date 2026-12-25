import { it, expect } from "vitest";
import { isKissaError } from "../contracts/rooms";
import {
  abandonedAudio,
  audioEnabled,
  audioPath,
  playbackAllowed,
  requireAudioEnabled,
  validateUpload,
} from "./audio";

it("keeps audio off unless the flag is exactly 1", () => {
  expect(audioEnabled(undefined)).toBe(false);
  expect(audioEnabled("true")).toBe(false);
  expect(audioEnabled("1")).toBe(true);
  expect(() => requireAudioEnabled(undefined)).toThrow();
  try {
    requireAudioEnabled(undefined);
  } catch (error) {
    expect(isKissaError(error, "unavailable")).toBe(true);
  }
});

it("builds a path inside the room folder and refuses a broken id", () => {
  expect(audioPath("7f3a9c2e-1b44-4f0a-9d21-1c2b3a4d5e6f", "story-audio-1")).toBe(
    "rooms/7f3a9c2e-1b44-4f0a-9d21-1c2b3a4d5e6f/story-audio-1.m4a",
  );
  for (const bad of ["", "rooms", "../etc"]) {
    expect(() => audioPath(bad, "story-audio-1")).toThrow();
  }
});

it("refuses an upload without consent, without audio, or over the limit", () => {
  const cases: [Parameters<typeof validateUpload>[0], string][] = [
    [{ mimeType: "audio/m4a", byteSize: 1000, consent: false }, "denied"],
    [{ mimeType: "text/plain", byteSize: 1000, consent: true }, "invalid"],
    [{ mimeType: "audio/m4a", byteSize: 0, consent: true }, "invalid"],
    [{ mimeType: "audio/m4a", byteSize: 5_000_000, consent: true }, "invalid"],
  ];
  for (const [input, code] of cases) {
    try {
      validateUpload(input);
      throw new Error("should have refused " + JSON.stringify(input));
    } catch (error) {
      expect(isKissaError(error, code as "denied" | "invalid")).toBe(true);
    }
  }
  expect(validateUpload({ mimeType: "audio/m4a", byteSize: 1000, consent: true })).toBe(true);
});

it("allows playback only for a member with consent and a live recording", () => {
  expect(
    playbackAllowed({ member: true, consent: true, hasAudio: true, audioDeleted: false }),
  ).toBe(true);
  const cases: [Parameters<typeof playbackAllowed>[0], string][] = [
    [{ member: false, consent: true, hasAudio: true, audioDeleted: false }, "denied"],
    [{ member: true, consent: false, hasAudio: true, audioDeleted: false }, "denied"],
    [{ member: true, consent: true, hasAudio: false, audioDeleted: false }, "not_found"],
    [{ member: true, consent: true, hasAudio: true, audioDeleted: true }, "not_found"],
  ];
  for (const [input, code] of cases) {
    try {
      playbackAllowed(input);
      throw new Error("should have refused " + JSON.stringify(input));
    } catch (error) {
      expect(isKissaError(error, code as "denied" | "not_found")).toBe(true);
    }
  }
});

it("finds only old, unattached recordings for cleanup", () => {
  const now = new Date("2026-12-26T00:00:00.000Z");
  const rows = [
    { id: "old", storagePath: "rooms/r-1/a.m4a", createdAt: "2026-12-24T00:00:00.000Z" },
    { id: "fresh", storagePath: "rooms/r-1/b.m4a", createdAt: "2026-12-25T23:00:00.000Z" },
    { id: "gone", storagePath: "rooms/r-1/c.m4a", createdAt: "2026-12-20T00:00:00.000Z", deletedAt: "2026-12-21T00:00:00.000Z" },
  ];
  expect(abandonedAudio(rows, now).map((row) => row.id)).toEqual(["old"]);
});
