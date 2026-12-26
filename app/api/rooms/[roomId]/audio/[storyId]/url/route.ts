import { requireCaller, requireMember } from "../../../../../../../lib/server/session";
import { toResponse } from "../../../../../../../lib/server/errors";
import {
  AUDIO_BUCKET,
  PLAYBACK_SECONDS,
  playbackAllowed,
  requireAudioEnabled,
} from "../../../../../../../lib/server/audio";
import { KissaError } from "../../../../../../../lib/contracts/rooms";

/** A fresh link, valid for a minute, for one story's recording. */
export async function GET(
  request: Request,
  context: { params: Promise<{ roomId: string; storyId: string }> },
) {
  try {
    const { roomId, storyId } = await context.params;
    requireAudioEnabled();
    const { client } = await requireCaller(request);
    await requireMember(client, roomId);

    const { data: story, error: storyError } = await client
      .from("room_stories")
      .select("id,room_id,audio_ref")
      .eq("id", storyId)
      .eq("room_id", roomId)
      .maybeSingle();
    if (storyError) throw storyError;

    const audioRef = story?.audio_ref ? String(story.audio_ref) : null;
    if (!audioRef) throw new KissaError("not_found", "No recording.");
    const { data: allowed, error } = await client.rpc("kissa_recording_available", {
      p_room: roomId, p_path: audioRef, p_story: storyId,
    });
    if (error) throw error;
    playbackAllowed({
      member: true, consent: allowed === true,
      hasAudio: true, audioDeleted: allowed !== true,
    });

    const { data: signed, error: signError } = await client.storage
      .from(AUDIO_BUCKET)
      .createSignedUrl(audioRef, PLAYBACK_SECONDS);
    if (signError) throw signError;
    if (!signed?.signedUrl)
      throw new KissaError("unavailable", "Could not prepare playback.");

    return Response.json({
      url: signed.signedUrl,
      expiresIn: PLAYBACK_SECONDS,
    }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    return toResponse(error);
  }
}
