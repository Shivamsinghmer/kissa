import { z } from "zod";
import { schema, fixture, assets } from "../../../lib/scene";
export async function POST(req: Request) {
  const key =
    process.env.KISSA_FIXTURE_MODE === "1"
      ? undefined
      : process.env.SARVAM_API_KEY;
  const fail = (error: string, status = 400) =>
    Response.json({ error }, { status });
  if (Number(req.headers.get("content-length")) > 4000000)
    return fail("Clip too large");
  const form = await req.formData().catch(() => null);
  if (!form) return fail("Invalid input");
  const input = z.string().trim().min(1).max(500).safeParse(form.get("text"));
  const scene = schema.safeParse(form.getAll("asset"));
  if (!scene.success) return fail("Invalid scene");
  const file = form.get("file");
  const translate = form.get("translate") === "yes";
  if (!key && (file || translate))
    return fail("Configure SARVAM_API_KEY in .env.local first", 503);
  async function call(path: string, data: object) {
    const audio = data instanceof FormData;
    const res = await fetch("https://api.sarvam.ai/" + path, {
      method: "POST",
      signal: AbortSignal.timeout(20000),
      headers: {
        "api-subscription-key": key!,
        ...(audio ? {} : { "Content-Type": "application/json" }),
      },
      body: audio ? data : JSON.stringify(data),
    });
    if (!res.ok) throw Error();
    return res.json();
  }
  try {
    if (file instanceof File) {
      if (file.size > 3900000 || !file.type.startsWith("audio/"))
        return fail("Select a short audio clip");
      const body = new FormData();
      body.set("file", file);
      body.set("model", "saaras:v3");
      body.set("mode", "codemix");
      return Response.json({
        text: z
          .string()
          .min(1)
          .parse((await call("speech-to-text", body)).transcript),
      });
    }
    if (!input.success) return fail("Enter a description");
    const text = input.data;
    if (translate) {
      const result = await call("translate", {
        model: "sarvam-translate:v1",
        input: text,
        source_language_code: "auto",
        target_language_code: form.get("target") === "hi" ? "hi-IN" : "en-IN",
      });
      return Response.json({
        caption: z.string().parse(result.translated_text),
      });
    }
    if (!key) return Response.json({ actions: fixture(text) });
    const result = await call("v1/chat/completions", {
      model: "sarvam-105b",
      reasoning_effort: null,
      max_tokens: 180,
      messages: [
        {
          role: "system",
          content:
            "Extract additions only. Reply with a plain JSON array of strings from " +
            assets.join(", ") +
            ". Courtyard means floor. Three walls means back,left,right. Repeat charpai for two beds. Unsupported, corrections or unclear means []. Current scene " +
            JSON.stringify(scene.data),
        },
        { role: "user", content: text },
      ],
    });
    return Response.json({
      actions: schema.parse(JSON.parse(result.choices[0].message.content)),
    });
  } catch {
    return fail(
      "Sarvam request failed or returned an invalid answer. Check credentials and retry.",
      502,
    );
  }
}
