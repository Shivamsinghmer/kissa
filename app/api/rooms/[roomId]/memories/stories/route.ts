import { requireCaller } from "../../../../../../lib/server/session";
import { toResponse } from "../../../../../../lib/server/errors";
import {
  parseBody,
  storyDraftSchema,
  toStory,
  type StoryRow,
} from "../../../../../../lib/server/memories";

/** Save one memory against one object. Original text only; captions are separate. */
export async function POST(
  request: Request,
  context: { params: Promise<{ roomId: string }> },
) {
  try {
    const { roomId } = await context.params;
    const { client } = await requireCaller(request);
    const draft = parseBody(
      storyDraftSchema,
      await request.json().catch(() => null),
      "Write the memory first.",
    );
    const { data, error } = await client.rpc("kissa_submit_memory", {
      p_room: roomId,
      p_request: draft.requestId ?? crypto.randomUUID(),
      p_kind: "story",
      p_target: draft.objectId,
      p_text: draft.text,
      p_language: draft.language,
      p_audio_ref: draft.audioRef ?? null,
    });
    if (error) throw error;
    return Response.json(toStory(data as StoryRow), { status: 201 });
  } catch (error) {
    return toResponse(error);
  }
}
