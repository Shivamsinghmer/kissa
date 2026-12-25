import { requireCaller } from "../../../../../../lib/server/session";
import { toResponse } from "../../../../../../lib/server/errors";

export async function POST(
  request: Request,
  context: { params: Promise<{ roomId: string; proposalId: string }> },
) {
  try {
    const { roomId, proposalId } = await context.params;
    const { client } = await requireCaller(request);
    const body = (await request.json().catch(() => ({}))) as { decision?: string };
    const decision = String(body.decision ?? "");
    if (decision !== "accept" && decision !== "discard")
      return Response.json(
        { error: "invalid", message: "Decision must be accept or discard." },
        { status: 400 },
      );
    const { data, error } = await client.rpc("kissa_decide_proposal", {
      p_proposal: proposalId,
      p_decision: decision,
      // Off by default: rooms.scene stays authoritative for the current renderer.
      p_object_events: process.env.KISSA_SCENE_EVENTS === "1",
    });
    if (error) throw error;
    return Response.json({ roomId, revision: Number(data) });
  } catch (error) {
    return toResponse(error);
  }
}
