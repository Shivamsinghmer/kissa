import { requireCaller } from "../../../../../lib/server/session";
import { toResponse } from "../../../../../lib/server/errors";
import { digestToken, expiresAt, inviteUrl, newInviteToken } from "../../../../../lib/server/invites";

export async function POST(
  request: Request,
  context: { params: Promise<{ roomId: string }> },
) {
  try {
    const { roomId } = await context.params;
    const { client } = await requireCaller(request);
    const token = newInviteToken();
    const { error } = await client.rpc("kissa_create_invite", {
      p_room: roomId,
      p_digest: digestToken(token),
      p_hours: 24,
    });
    if (error) throw error;
    return Response.json(
      {
        invite: {
          token,
          url: inviteUrl(new URL(request.url).origin, token),
          expiresAt: expiresAt(),
        },
      },
      { status: 201 },
    );
  } catch (error) {
    return toResponse(error);
  }
}
