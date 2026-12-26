import { requireCaller } from "../../../../../../../lib/server/session";
import { toResponse } from "../../../../../../../lib/server/errors";
import { KissaError } from "../../../../../../../lib/contracts/rooms";
import {
  answerDraftSchema,
  parseBody,
  toQuestion,
  type QuestionRow,
} from "../../../../../../../lib/server/memories";

/** Answer a question. The reply comes back with the question it belongs to. */
export async function POST(
  request: Request,
  context: { params: Promise<{ roomId: string; questionId: string }> },
) {
  try {
    const { roomId, questionId } = await context.params;
    const { client } = await requireCaller(request);
    const draft = parseBody(
      answerDraftSchema,
      await request.json().catch(() => null),
      "Write the answer first.",
    );
    const { error: answerError } = await client.rpc("kissa_submit_memory", {
      p_room: roomId,
      p_request: draft.requestId ?? crypto.randomUUID(),
      p_kind: "answer",
      p_target: questionId,
      p_text: draft.text,
      p_language: draft.language,
    });
    if (answerError) throw answerError;

    const { data: question, error: questionError } = await client
      .from("room_questions")
      .select("id,room_id,object_id,body,language,created_at")
      .eq("id", questionId)
      .eq("room_id", roomId)
      .maybeSingle();
    if (questionError) throw questionError;
    if (!question)
      throw new KissaError("not_found", "That question does not exist.");

    const { data: answers, error: answersError } = await client
      .from("room_answers")
      .select("id,question_id,body,language,created_at")
      .eq("question_id", questionId)
      .order("created_at", { ascending: true });
    if (answersError) throw answersError;

    return Response.json(
      toQuestion(question as QuestionRow, answers ?? []),
      { status: 201 },
    );
  } catch (error) {
    return toResponse(error);
  }
}
