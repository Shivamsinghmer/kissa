import { requireCaller } from "../../../../../lib/server/session";
import { toResponse } from "../../../../../lib/server/errors";

export async function POST(
  request: Request,
  context: { params: Promise<{ roomId: string }> },
) {
  try {
    const { roomId } = await context.params;
    const { client } = await requireCaller(request);
    const body = (await request.json().catch(() => ({}))) as {
      baseRevision?: number;
      changes?: unknown;
    };
    const baseRevision = Number(body.baseRevision);
    if (!Number.isInteger(baseRevision) || baseRevision < 0)
      return Response.json(
        { error: "invalid", message: "baseRevision must be a whole number." },
        { status: 400 },
      );
    if (!Array.isArray(body.changes) || body.changes.length === 0)
      return Response.json(
        { error: "invalid", message: "A proposal needs at least one change." },
        { status: 400 },
      );
    const { data, error } = await client.rpc("kissa_propose", {
      p_room: roomId,
      p_base: baseRevision,
      p_changes: body.changes,
    });
    if (error) throw error;
    const proposal = Array.isArray(data) ? data[0] : data;
    return Response.json(
      {
        proposal: {
          id: String(proposal.id),
          roomId: String(proposal.room_id),
          baseRevision: Number(proposal.base_revision),
          changes: proposal.changes,
          status: String(proposal.status),
        },
      },
      { status: 201 },
    );
  } catch (error) {
    return toResponse(error);
  }
}
