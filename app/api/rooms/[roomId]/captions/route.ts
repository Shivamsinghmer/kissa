import { requireCaller, requireMember } from "../../../../../lib/server/session";
import { toResponse } from "../../../../../lib/server/errors";
import { KissaError, type Language } from "../../../../../lib/contracts/rooms";
import {
  captionFor,
  captionRequestSchema,
  translateCaption,
  type CaptionStore,
} from "../../../../../lib/server/captions";
import { parseBody,languageSchema } from "../../../../../lib/server/memories";

/**
 * Caption one story, or any text, in the other language.
 *
 * A story caption is cached against its version, so a second reader costs no
 * provider call. Nothing is logged: the text goes to Sarvam and into the row.
 */
export async function POST(
  request: Request,
  context: { params: Promise<{ roomId: string }> },
) {
  try {
    const { roomId } = await context.params;
    const { client } = await requireCaller(request);
    await requireMember(client, roomId);
    const body = parseBody(
      captionRequestSchema,
      await request.json().catch(() => null),
      "Send text or a story to caption.",
    );

    let text = body.text ?? "";
    let source: Language = body.source ?? "hi";
    let story: { id: string; version: number } | null = null;

    if (body.storyId) {
      const { data: row, error } = await client
        .from("room_stories")
        .select("id,room_id,version,body,language")
        .eq("id", body.storyId)
        .eq("room_id", roomId)
        .maybeSingle();
      if (error) throw error;
      if (!row)
        throw new KissaError("not_found", "That story does not exist.");
      text = String(row.body);
      source = languageSchema.parse(row.language);
      story = { id: String(row.id), version: Number(row.version ?? 1) };
    }

    if (source === body.target)
      return Response.json({
        caption: text,
        language: body.target,
        cached: true,
      });

    const store: CaptionStore = {
      async read(storyId, version, language) {
        const { data } = await client
          .from("story_translations")
          .select("body")
          .eq("story_id", storyId)
          .eq("version", version)
          .eq("language", language)
          .maybeSingle();
        return data ? String(data.body) : null;
      },
      async write(storyId, _version, language, caption) {
        const { error } = await client.rpc("kissa_remember_caption", {
          p_story: storyId,
          p_language: language,
          p_body: caption,
        });
        if (error) throw error;
      },
    };

    const key = process.env.SARVAM_API_KEY;
    if (!key) {
      const cached = story
        ? await store.read(story.id, story.version, body.target)
        : null;
      if (cached)
        return Response.json({
          caption: cached,
          language: body.target,
          cached: true,
        });
      throw new KissaError(
        "unavailable",
        "Captions need SARVAM_API_KEY in .env.local.",
      );
    }

    const result = await captionFor({
      text,
      source,
      target: body.target,
      story,
      store,
      translate: (call) => translateCaption({ ...call, key }),
    });
    return Response.json(result);
  } catch (error) {
    return toResponse(error);
  }
}
