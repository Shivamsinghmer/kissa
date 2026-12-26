import { requireCaller } from "../../../../../../lib/server/session";
import { toResponse } from "../../../../../../lib/server/errors";
import {
  AUDIO_BUCKET,
  abandonedAudio,
  requireAudioEnabled,
} from "../../../../../../lib/server/audio";

/**
 * Remove recordings that were uploaded and never attached to a story. The host
 * runs this; the rule for what counts as abandoned lives in lib/server/audio.
 */
export async function POST(
  request: Request,
  context: { params: Promise<{ roomId: string }> },
) {
  try {
    const { roomId } = await context.params;
    requireAudioEnabled();
    const { client } = await requireCaller(request);
    const { data, error } = await client.rpc("kissa_abandoned_audio", {
      p_room: roomId,
      p_hours: 24,
    });
    if (error) throw error;

    const rows = (data ?? []).map((row: Record<string, unknown>) => ({
      id: String(row.id),
      storagePath: String(row.storage_path),
      createdAt: String(row.created_at),
      deletedAt: row.deleted_at ? String(row.deleted_at) : null,
    }));
    const stale = abandonedAudio(rows, new Date());
    if (!stale.length) return Response.json({ removed: 0 });

    const { data: deleted, error: removeError } = await client.storage
      .from(AUDIO_BUCKET)
      .remove(stale.map((row) => row.storagePath));
    if (removeError) throw removeError;

    const confirmed = new Set((deleted ?? []).map((file) => file.name));
    let removed = 0;
    for (const row of stale) {
      if (!confirmed.has(row.storagePath)) continue;
      const { data: marked, error: markError } = await client.rpc("kissa_mark_audio_deleted", {
        p_path: row.storagePath,
      });
      if (!markError && marked === true) removed += 1;
    }
    return Response.json({ removed, pending: stale.length - removed });
  } catch (error) {
    return toResponse(error);
  }
}
