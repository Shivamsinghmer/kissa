import { requireCaller } from "../../../../lib/server/session";
import { toResponse } from "../../../../lib/server/errors";
import { digestToken } from "../../../../lib/server/invites";

export async function POST(request: Request) {
  try {
    const { client } = await requireCaller(request);
    const body = (await request.json().catch(() => ({}))) as { token?: string };
    const token = String(body.token ?? "").trim();
    if (token.length < 16)
      return Response.json(
        { error: "not_found", message: "That invitation does not exist." },
        { status: 404 },
      );
    const { data, error } = await client.rpc("kissa_redeem_invite", {
      p_digest: digestToken(token),
    });
    if (error) throw error;
    return Response.json({ roomId: String(data) });
  } catch (error) {
    return toResponse(error);
  }
}
