import { requireCaller } from "../../../lib/server/session";
import { toResponse } from "../../../lib/server/errors";

export async function GET(request: Request) {
  try {
    const { userId, client } = await requireCaller(request);
    const { data: memberships, error: memberError } = await client
      .from("room_members")
      .select("room_id,role")
      .eq("user_id", userId)
      .eq("active", true);
    if (memberError) throw memberError;
    const ids = (memberships ?? []).map((row) => String(row.room_id));
    if (ids.length === 0) return Response.json({ rooms: [] });

    const { data: rooms, error } = await client
      .from("rooms")
      .select("id,title,revision,created_at")
      .in("id", ids)
      .order("created_at", { ascending: false });
    if (error) throw error;

    const roles = new Map(
      (memberships ?? []).map((row) => [String(row.room_id), String(row.role)]),
    );
    return Response.json({
      rooms: (rooms ?? []).map((room) => ({
        id: String(room.id),
        title: String(room.title),
        revision: Number(room.revision ?? 0),
        role: roles.get(String(room.id)) ?? "guest",
        updatedAt: String(room.created_at ?? new Date().toISOString()),
      })),
    });
  } catch (error) {
    return toResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    const { client } = await requireCaller(request);
    const body = (await request.json().catch(() => ({}))) as { title?: string };
    const title = String(body.title ?? "").trim();
    if (title.length < 1 || title.length > 120)
      return Response.json(
        { error: "invalid", message: "Give the room a title of 1 to 120 characters." },
        { status: 400 },
      );
    const { data, error } = await client.rpc("kissa_create_room", { p_title: title });
    if (error) throw error;
    const room = Array.isArray(data) ? data[0] : data;
    return Response.json(
      {
        room: {
          id: String(room.id),
          title: String(room.title),
          revision: Number(room.revision ?? 0),
        },
      },
      { status: 201 },
    );
  } catch (error) {
    return toResponse(error);
  }
}
