import { requireCaller } from "../../../../../../../lib/server/session";
import { toResponse } from "../../../../../../../lib/server/errors";

/** The contributor who wrote a memory is the only one who can delete it. */
export async function DELETE(
  request: Request,
  context: { params: Promise<{ roomId: string; storyId: string }> },
) {
  try {
    const { storyId } = await context.params;
    const { client } = await requireCaller(request);
    const { error } = await client.rpc("kissa_delete_story", {
      p_story: storyId,
    });
    if (error) throw error;
    return Response.json({ deleted: true });
  } catch (error) {
    return toResponse(error);
  }
}
