import { requireCaller, requireMember } from "../../../../../../lib/server/session";
import { toResponse } from "../../../../../../lib/server/errors";

// A bounded text projection for member-initiated search. No audio paths,
// private labels, profiles or questions leave the room.
export async function GET(request: Request, context:{params: Promise<{roomId:string}>}) {
  try {
    const {roomId} = await context.params;
    const {client} = await requireCaller(request);
    await requireMember(client, roomId);
    const objects = await client.from("room_scene_objects").select("object_id").eq("room_id",roomId);
    if (objects.error) throw objects.error;
    const active = objects.data.map(row=>row.object_id);
    if (!active.length) return Response.json([], {headers:{"Cache-Control":"private, no-store"}});
    const {data,error} = await client.from("room_stories").select("object_id,body")
      .eq("room_id",roomId).in("object_id",active).order("created_at",{ascending:false}).limit(12);
    if (error) throw error;
    return Response.json(data.map(row=>({objectId:row.object_id, original:row.body.slice(0,500)})).reverse(),
      {headers:{"Cache-Control":"private, no-store"}});
  } catch(error) { return toResponse(error); }
}
