import { requireCaller } from "../../../../../../lib/server/session";
import { toResponse } from "../../../../../../lib/server/errors";
import {
  parseBody,
  questionDraftSchema,
  toQuestion,
  type QuestionRow,
} from "../../../../../../lib/server/memories";

/** Leave a question on an object for a relative to answer later. */
export async function POST(
  request: Request,
  context: { params: Promise<{ roomId: string }> },
) {
  try {
    const { roomId } = await context.params;
    const { client } = await requireCaller(request);
    const draft = parseBody(
      questionDraftSchema,
      await request.json().catch(() => null),
      "Write the question first.",
    );
    const { data, error } = await client.rpc("kissa_submit_memory", {
      p_room: roomId,
      p_request: draft.requestId ?? crypto.randomUUID(),
      p_kind: "question",
      p_target: draft.objectId,
      p_text: draft.text,
      p_language: draft.language,
    });
    if (error) throw error;
    return Response.json(toQuestion(data as QuestionRow, []), { status: 201 });
  } catch (error) {
    return toResponse(error);
  }
}
