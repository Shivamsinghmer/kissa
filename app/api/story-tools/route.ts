import { z } from "zod";
import { languageSchema } from "../../../lib/languages";
import { tools, dubLanguages } from "../../../lib/memoryTools";
import { ProviderError, sarvamTools } from "../../../lib/sarvamTools.server";
import {
  authorize,
  configuration,
  json,
} from "../../../lib/server/memoryAccess";

export const maxDuration = 180;
export function GET() {
  return json(configuration());
}

const memories = z
  .array(
    z.object({
      objectId: z.string().trim().min(1).max(100),
      original: z.string().trim().min(1).max(500),
    }),
  )
  .min(1)
  .max(12);
const bad = () => json({ error: "Check the input and file format." }, 400);
export async function POST(req: Request) {
  const config = configuration();
  if (!config.live)
    return json({ error: "Live tools are off in this demo." }, 503);
  const denied = await authorize(req);
  if (denied) return denied;
  const size = Number(req.headers.get("content-length"));
  if (!size || size > 4100000)
    return json({ error: "Use a file up to 4 MB." }, 413);
  const data = await req.formData().catch(() => null);
  if (!data || data.get("consent") !== "yes") return bad();
  const client = sarvamTools(
    process.env.SARVAM_API_KEY!,
    AbortSignal.any([req.signal, AbortSignal.timeout(155000)]),
  );
  try {
    const tool = z.enum(tools).parse(data.get("tool"));
    if (tool === "search" || tool === "archive") {
      const stories = memories.parse(JSON.parse(String(data.get("stories"))));
      if (tool === "search")
        return json(
          await client.search(
            stories,
            z.string().trim().min(1).max(200).parse(data.get("query")),
          ),
        );
      if (!config.archive)
        return json({ error: "Ask the host to set up the archivist." }, 503);
      return json(
        await client.archive(process.env.SARVAM_ARCHIVIST_ID!, stories),
      );
    }
    const file = data.get("file");
    if (!(file instanceof File) || !file.size || file.size > 4000000)
      return bad();
    if (tool === "document") {
      if (!["image/jpeg", "image/png"].includes(file.type)) return bad();
      return json(
        await client.document(file, languageSchema.parse(data.get("language"))),
      );
    }
    if (!/^audio\/(wav|x-wav|mpeg|mp4|webm|ogg)$/.test(file.type)) return bad();
    if (tool === "dictate") return json(await client.dictate(file));
    if (
      tool === "dub" &&
      ["audio/wav", "audio/x-wav", "audio/mpeg", "audio/mp4"].includes(
        file.type,
      )
    )
      return json(
        await client.dub(
          file,
          z.enum(dubLanguages).parse(data.get("language")),
        ),
      );
    return bad();
  } catch (error) {
    if (error instanceof SyntaxError) return bad();
    if (error instanceof z.ZodError) return bad();
    const status = error instanceof ProviderError ? error.status : 502;
    return json(
      {
        error:
          status === 429
            ? "Sarvam is busy. Please try later."
            : "The tool could not finish. Your draft is unchanged.",
      },
      status === 429 ? 429 : 502,
    );
  }
}
