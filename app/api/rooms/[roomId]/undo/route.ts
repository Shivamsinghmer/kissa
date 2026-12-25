import { requireCaller } from "../../../../../lib/server/session";
import { toResponse } from "../../../../../lib/server/errors";

export async function POST(
  request: Request,
  context: { params: Promise<{ roomId: string }> },
) {
  try {
    const { roomId } = await context.params;
    const { client } = await requireCaller(request);
    const body = (await request.json().catch(() => ({}))) as { baseRevision?: number };
    const baseRevision = Number(body.baseRevision);
    if (!Number.isInteger(baseRevision) || baseRevision < 0)
      return Response.json(
        { error: "invalid", message: "baseRevision must be a whole number." },
        { status: 400 },
      );
    const { data, error } = await client.rpc("kissa_undo", {
      p_room: roomId,
      p_base: baseRevision,
    });
    if (error) throw error;
    return Response.json({ roomId, revision: Number(data) });
  } catch (error) {
    return toResponse(error);
  }
}
