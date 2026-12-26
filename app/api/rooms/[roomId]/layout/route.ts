import { z } from "zod";
import { layoutSchema } from "../../../../../lib/placement/room";
import { requireCaller } from "../../../../../lib/server/session";
import { toResponse } from "../../../../../lib/server/errors";

const baseRevision = z.number().int().nonnegative();
const requestSchema = z.discriminatedUnion("action", [
  z.strictObject({ action: z.literal("read") }),
  z.strictObject({ action: z.literal("undo"), baseRevision }),
  z.strictObject({ action: z.enum(["accept", "discard"]), id: z.uuid() }),
  z.strictObject({
    action: z.literal("share"),
    baseRevision,
    objects: layoutSchema.refine(
      (items) => items.length > 0 && items.every((o) => z.uuid().safeParse(o.id).success),
    ),
  }),
]);

// A separate endpoint keeps v1 full replacements out of legacy transform RPCs.
export async function POST(
  request: Request,
  context: { params: Promise<{ roomId: string }> },
) {
  try {
    if (process.env.NEXT_PUBLIC_KISSA_SHARED_LAYOUTS !== "1")
      return Response.json({ error: "unavailable" }, { status: 503 });
    const { roomId } = await context.params;
    const { client } = await requireCaller(request);
    const parsed = requestSchema.safeParse(await request.json().catch(() => null));
    if (!z.uuid().safeParse(roomId).success || !parsed.success)
      return Response.json({ error: "invalid", message: "Invalid room edit." }, { status: 400 });
    const { action, ...input } = parsed.data;
    const { data, error } = await client.rpc("kissa_editor", {
      p_room: roomId, p_action: action, p_input: input,
    });
    if (error) throw error;
    return Response.json(data, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    return toResponse(error);
  }
}
