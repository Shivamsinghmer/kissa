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
    let deleted = false;
    if (audioRef) {
      const { data: row, error: audioError } = await client
        .from("room_audio_objects")
        .select("storage_path,deleted_at")
        .eq("storage_path", audioRef)
        .maybeSingle();
      if (audioError) throw audioError;
      deleted = Boolean(row?.deleted_at);
    }

    // A withdrawn consent marks the recording deleted, which is why one flag
    // answers both "gone" and "no longer permitted".
    playbackAllowed({
      member: true,
      consent: !deleted,
      hasAudio: Boolean(audioRef),
      audioDeleted: deleted,
    });

    const { data: signed, error: signError } = await client.storage
      .from(AUDIO_BUCKET)
      .createSignedUrl(audioRef as string, PLAYBACK_SECONDS);
    if (signError) throw signError;
    if (!signed?.signedUrl)
      throw new KissaError("unavailable", "Could not prepare playback.");

    return Response.json({
      url: signed.signedUrl,
      expiresIn: PLAYBACK_SECONDS,
    });
  } catch (error) {
    return toResponse(error);
  }
}
