/**
 * Private audio rules, in one place and testable without a database.
 *
 * A recording is private by default: it sits in a private bucket under the
 * room folder, an upload needs recorded consent, and playback is a signed URL
 * that expires in a minute. The flag keeps all of it off until the bucket and
 * the migration exist, so a deployment without them refuses instead of
 * pretending to save audio.
 */
import { KissaError } from "../contracts/rooms";

export const AUDIO_BUCKET = "kissa-audio";
export const MAX_AUDIO_BYTES = 4_194_304;
export const PLAYBACK_SECONDS = 60;
export const ABANDONED_AFTER_HOURS = 24;

export function audioEnabled(value = process.env.KISSA_AUDIO) {
  return value === "1";
}

export function requireAudioEnabled(value = process.env.KISSA_AUDIO) {
  if (!audioEnabled(value))
    throw new KissaError(
      "unavailable",
      "Private audio is not switched on in this deployment.",
    );
}

/** The server owns the path; the browser never chooses it. */
export function audioPath(roomId: string, fileId: string) {
  if (!/^[0-9a-fA-F-]{8,64}$/.test(roomId))
    throw new KissaError("invalid", "That room ID is not valid.");
  if (!/^[0-9a-zA-Z-]{8,64}$/.test(fileId))
    throw new KissaError("invalid", "That recording ID is not valid.");
  return "rooms/" + roomId.toLowerCase() + "/" + fileId + ".m4a";
}

export function validateUpload(input: {
  mimeType: string | null;
  byteSize: number;
  consent: boolean;
}) {
  if (!input.consent)
    throw new KissaError(
      "denied",
      "Ask the speaker before storing their voice.",
    );
  if (!input.mimeType || !input.mimeType.startsWith("audio/"))
    throw new KissaError("invalid", "That file is not a recording.");
  if (!Number.isFinite(input.byteSize) || input.byteSize <= 0)
    throw new KissaError("invalid", "That recording is empty.");
  if (input.byteSize > MAX_AUDIO_BYTES)
    throw new KissaError("invalid", "Keep a recording under 4 MB.");
  return true;
}

export function playbackAllowed(input: {
  member: boolean;
  consent: boolean;
  hasAudio: boolean;
  audioDeleted: boolean;
}) {
  if (!input.member)
    throw new KissaError("denied", "You do not have access to this room.");
  if (input.audioDeleted || !input.hasAudio)
    throw new KissaError("not_found", "That recording is no longer available.");
  if (!input.consent)
    throw new KissaError(
      "denied",
      "The speaker withdrew permission to play this recording.",
    );
  return true;
}

/** Rows the cleanup route may remove: old, never attached, not already gone. */
export function abandonedAudio(
  rows: { id: string; storagePath: string; createdAt: string; deletedAt?: string | null }[],
  now: Date,
  maxAgeHours = ABANDONED_AFTER_HOURS,
) {
  const cutoff = now.getTime() - maxAgeHours * 3600_000;
  return rows.filter(
    (row) =>
      !row.deletedAt &&
      Date.parse(row.createdAt) < cutoff &&
      row.storagePath.startsWith("rooms/"),
  );
}
