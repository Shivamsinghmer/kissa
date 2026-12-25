import { requireCaller } from "../../../../../lib/server/session";
import { toResponse } from "../../../../../lib/server/errors";

export async function GET(
  request: Request,
  context: { params: Promise<{ roomId: string }> },
) {
  try {
    const { roomId } = await context.params;
    const { client } = await requireCaller(request);
    const { data: room, error } = await client
      .from("rooms")
      .select("id,title,revision,scene")
      .eq("id", roomId)
      .maybeSingle();
    if (error) throw error;
    if (!room)
      return Response.json(
        { error: "not_found", message: "That room does not exist." },
        { status: 404 },
      );
    const { data: events } = await client
      .from("room_events")
      .select("revision,kind,payload,created_at")
      .eq("room_id", roomId)
      .order("revision", { ascending: false })
      .limit(20);
    return Response.json({
      roomId: String(room.id),
      title: String(room.title),
      revision: Number(room.revision ?? 0),
      scene: room.scene ?? [],
      events: events ?? [],
    });
  } catch (error) {
    return toResponse(error);
  }
}
