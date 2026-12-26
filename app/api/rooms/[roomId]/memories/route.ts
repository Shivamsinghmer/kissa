import { audioEnabled } from "../../../../../lib/server/audio";
import { requireCaller, requireMember } from "../../../../../lib/server/session";
import { toResponse } from "../../../../../lib/server/errors";
import {
  groupMemories,
  objectIdSchema,
  type AnswerRow,
} from "../../../../../lib/server/memories";

/** Read the stories and questions attached to one object in one room. */
export async function GET(
  request: Request,
  context: { params: Promise<{ roomId: string }> },
) {
  try {
    const { roomId } = await context.params;
    const requested = new URL(request.url).searchParams.get("objectId") ?? "";
    const objectId = objectIdSchema.safeParse(requested);
    if (!objectId.success)
      return Response.json(
        { error: "invalid", message: "Name the object to read its memories." },
        { status: 400 },
      );
    const { client, userId } = await requireCaller(request);
    await requireMember(client, roomId);

    const { data: stories, error: storyError } = await client
      .from("room_stories")
      .select("id,room_id,object_id,body,language,author_id,audio_ref,version,created_at")
      .eq("room_id", roomId)
      .eq("object_id", objectId.data)
      .order("created_at", { ascending: true });
    if (storyError) throw storyError;

    const { data: questions, error: questionError } = await client
      .from("room_questions")
      .select("id,room_id,object_id,body,language,created_at")
      .eq("room_id", roomId)
      .eq("object_id", objectId.data)
      .order("created_at", { ascending: true });
    if (questionError) throw questionError;

    const questionIds = (questions ?? []).map((row) => String(row.id));
    let answers: AnswerRow[] = [];
    if (questionIds.length) {
      const { data: rows, error: answerError } = await client
        .from("room_answers")
        .select("id,question_id,body,language,created_at")
        .in("question_id", questionIds)
        .order("created_at", { ascending: true });
      if (answerError) throw answerError;
      answers = rows ?? [];
    }

    const memories = groupMemories(stories ?? [], questions ?? [], answers);
    const available = new Set<string>();
    if (audioEnabled()) {
      // A missing audio migration or unavailable storage must leave text readable.
      const { data, error } = await client.rpc("kissa_has_audio_consent", { p_room: roomId });
      if (!error && typeof data === "boolean") {
        memories.audio = { consent: data };
        if (memories.stories.some((story) => story.audioRef)) {
          const rows = await client.from("room_audio_objects")
            .select("storage_path")
            .eq("room_id", roomId)
            .eq("object_id", objectId.data)
            .is("deleted_at", null)
            .is("cleanup_started_at", null);
          for (const row of rows.data ?? []) available.add(row.storage_path);
        }
      }
    }
    memories.stories.forEach((story, index) => {
      story.isMine = stories?.[index].author_id === userId;
      if (story.audioRef && !available.has(story.audioRef)) story.audioRef = null;
    });
    return Response.json(memories, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    return toResponse(error);
  }
}
