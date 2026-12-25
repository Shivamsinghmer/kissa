import { requireCaller, requireMember } from "../../../../../../lib/server/session";
import { toResponse } from "../../../../../../lib/server/errors";
import { requireAudioEnabled } from "../../../../../../lib/server/audio";
import { parseBody } from "../../../../../../lib/server/memories";
import { z } from "zod";

const consentSchema = z.object({ consent: z.boolean() });

/** The speaker's own switch: record or withdraw permission to store their voice. */
export async function POST(
  request: Request,
  context: { params: Promise<{ roomId: string }> },
) {
  try {
    const { roomId } = await context.params;
    requireAudioEnabled();
    const { client } = await requireCaller(request);
    await requireMember(client, roomId);
    const body = parseBody(
      consentSchema,
      await request.json().catch(() => null),
      "Say whether the speaker agreed.",
    );
    const { data, error } = await client.rpc("kissa_set_audio_consent", {
      p_room: roomId,
      p_consent: body.consent,
    });
    if (error) throw error;
    return Response.json({
      consent: body.consent,
      grantedAt: data?.granted_at ?? null,
      revokedAt: data?.revoked_at ?? null,
    });
  } catch (error) {
    return toResponse(error);
  }
}
