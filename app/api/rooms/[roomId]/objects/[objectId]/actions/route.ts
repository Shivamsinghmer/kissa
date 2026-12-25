import { requireCaller, requireMember } from "../../../../../../../lib/server/session";
import { toResponse } from "../../../../../../../lib/server/errors";
import { contextualActions } from "../../../../../../../lib/server/actions";
import { objectIdSchema } from "../../../../../../../lib/server/memories";

/**
 * Which controls an object offers this caller.
 *
 * While the object table is empty the scene is still the legacy array, so the
 * server cannot check the ID; it says so with checkedAgainst instead of
 * pretending the object was verified.
 */
export async function GET(
  request: Request,
  context: { params: Promise<{ roomId: string; objectId: string }> },
) {
  try {
    const { roomId, objectId } = await context.params;
    const parsed = objectIdSchema.safeParse(objectId);
    if (!parsed.success)
      return Response.json(
        { error: "invalid", message: "That object ID is not valid." },
        { status: 400 },
      );
    const { client, userId } = await requireCaller(request);
    await requireMember(client, roomId);

    const { data: object, error: objectError } = await client
      .from("room_scene_objects")
      .select("object_id")
      .eq("room_id", roomId)
      .eq("object_id", parsed.data)
      .maybeSingle();
    if (objectError) throw objectError;

    const { count, error: countError } = await client
      .from("room_scene_objects")
      .select("object_id", { count: "exact", head: true })
      .eq("room_id", roomId);
    if (countError) throw countError;

    const { data: stories, error: storyError } = await client
      .from("room_stories")
      .select("id,author_id,audio_ref")
      .eq("room_id", roomId)
      .eq("object_id", parsed.data);
    if (storyError) throw storyError;

    const { data: questions, error: questionError } = await client
      .from("room_questions")
      .select("id")
      .eq("room_id", roomId)
      .eq("object_id", parsed.data);
    if (questionError) throw questionError;

    const questionIds = (questions ?? []).map((row) => String(row.id));
    let answered: string[] = [];
    if (questionIds.length) {
      const { data: rows, error: answerError } = await client
        .from("room_answers")
        .select("question_id")
        .in("question_id", questionIds);
      if (answerError) throw answerError;
      answered = (rows ?? []).map((row) => String(row.question_id));
    }

    return Response.json(
      contextualActions({
        objectId: parsed.data,
        // No object rows yet means the legacy array scene; the ID is trusted
        // as far as the panel is concerned, and reported as unverified.
        objectKnown: Boolean(object) || (count ?? 0) === 0,
        callerId: userId,
        stories: (stories ?? []).map((row) => ({
          id: String(row.id),
          authorId: String(row.author_id),
          audioRef: row.audio_ref ? String(row.audio_ref) : null,
        })),
        questions: questionIds.map((id) => ({
          id,
          answered: answered.includes(id),
        })),
      }),
    );
  } catch (error) {
    return toResponse(error);
  }
}
