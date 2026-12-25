import { requireCaller, requireMember } from "../../../../../lib/server/session";
import { toResponse } from "../../../../../lib/server/errors";
import {
  AUDIO_BUCKET,
  audioPath,
  requireAudioEnabled,
  validateUpload,
} from "../../../../../lib/server/audio";
import { objectIdSchema } from "../../../../../lib/server/memories";
import { KissaError } from "../../../../../lib/contracts/rooms";

/**
 * Store one recording for one object. The path is chosen here, not by the
 * browser, and the bucket is private; the returned reference is a path, never
 * a URL, so nothing is playable without a fresh signed link.
 */
export async function POST(
  request: Request,
  context: { params: Promise<{ roomId: string }> },
) {
  try {
    const { roomId } = await context.params;
    requireAudioEnabled();
    const { client } = await requireCaller(request);
    await requireMember(client, roomId);

    const form = await request.formData().catch(() => null);
    if (!form) throw new KissaError("invalid", "Send the recording as a file.");
    const file = form.get("file");
    if (!(file instanceof File))
      throw new KissaError("invalid", "Send the recording as a file.");
    const objectId = objectIdSchema.safeParse(form.get("objectId"));
    if (!objectId.success)
      throw new KissaError("invalid", "Name the object this belongs to.");
    validateUpload({
      mimeType: file.type || null,
      byteSize: file.size,
      consent: form.get("consent") === "yes",
    });

    const path = audioPath(roomId, crypto.randomUUID());
    const { error: uploadError } = await client.storage
      .from(AUDIO_BUCKET)
      .upload(path, file, { contentType: file.type, upsert: false });
    if (uploadError) throw uploadError;

    const { data, error } = await client.rpc("kissa_register_audio", {
      p_room: roomId,
      p_object: objectId.data,
      p_path: path,
      p_mime: file.type,
      p_bytes: file.size,
    });
    if (error) {
      // The row is the record of consent and ownership; without it the blob
      // must not linger, so remove what was just written.
      await client.storage.from(AUDIO_BUCKET).remove([path]);
      throw error;
    }
    return Response.json(
      { audioRef: path, byteSize: Number(data?.byte_size ?? file.size) },
      { status: 201 },
    );
  } catch (error) {
    return toResponse(error);
  }
}
