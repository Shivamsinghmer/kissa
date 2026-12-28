import { requireCaller } from "../../../../lib/server/session";
import { toResponse } from "../../../../lib/server/errors";
import { summarizeHomes } from "../../../../lib/i18n/homeOverview";

// Read only through the signed-in user's RLS client. A dashboard never needs
// family text, audio links, contributor IDs or the contents of a private note.
export async function GET(request: Request) {
  try {
    const { client, userId } = await requireCaller(request);
    const mine = await client
      .from("room_members")
      .select("room_id")
      .eq("user_id", userId)
      .eq("active", true)
      .order("created_at", { ascending: false })
      .limit(24);
    if (mine.error) throw mine.error;
    const ids = mine.data.map((row) => row.room_id);
    const headers = { "Cache-Control": "private, no-store" };
    if (!ids.length) return Response.json({}, { headers });
    const [members, pieces, stories, questions, replies] = await Promise.all([
      client
        .from("room_members")
        .select("room_id")
        .in("room_id", ids)
        .eq("active", true),
      client
        .from("room_scene_objects")
        .select("room_id,object_id,asset,x,z")
        .in("room_id", ids),
      client
        .from("room_stories")
        .select("room_id,object_id,id,created_at")
        .in("room_id", ids)
        .order("created_at", { ascending: false })
        .limit(60),
      client
        .from("room_questions")
        .select("room_id,object_id,id,created_at,room_answers(count)")
        .in("room_id", ids)
        .order("created_at", { ascending: false })
        .limit(60),
      client
        .from("room_answers")
        .select("created_at,room_questions!inner(room_id,object_id,id)")
        .in("room_questions.room_id", ids)
        .order("created_at", { ascending: false })
        .limit(60),
    ]);
    for (const result of [members, pieces, stories, questions, replies])
      if (result.error) throw result.error;
    return Response.json(
      summarizeHomes(ids, members.data!, pieces.data!, [
        ...stories.data!.map((s) => ({ ...s, kind: "story" as const })),
        ...questions
          .data!.filter((q) => q.room_answers[0]?.count === 0)
          .map((q) => ({ ...q, kind: "question" as const })),
        ...replies.data!.flatMap((r) =>
          [r.room_questions].flat().map((q) => ({
            ...q,
            created_at: r.created_at,
            kind: "reply" as const,
          })),
        ),
      ]),
      { headers },
    );
  } catch (error) {
    return toResponse(error);
  }
}
