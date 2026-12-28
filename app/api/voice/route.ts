import { z } from "zod";
import { languageSchema, providerCode, speaksWith } from "../../../lib/languages";

/**
 * Speak stored text with Sarvam, for a memory that has no recording of its own.
 *
 * This is a generated voice, never a relative's: the card says which it is. The
 * key stays on the server, the audio is not stored, and nothing is logged.
 */
const request = z.object({
  text: z.string().trim().min(1).max(500),
  language: languageSchema,
});

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = request.safeParse(body);
  if (!parsed.success)
    return Response.json(
      { error: "invalid", message: "Send the words to speak." },
      { status: 400 },
    );
  // The model reads eleven languages. Anything else belongs to the browser
  // voice, and saying so here keeps the card honest about who spoke.
  const speaker = speaksWith(parsed.data.language);
  if (!speaker)
    return Response.json(
      {
        error: "unsupported",
        message: "This language has no Sarvam voice yet.",
      },
      { status: 400 },
    );
  const key = process.env.SARVAM_API_KEY;
  if (!key)
    return Response.json(
      {
        error: "unavailable",
        message: "Voice playback needs SARVAM_API_KEY in .env.local.",
      },
      { status: 503 },
    );

  let response: Response;
  try {
    response = await fetch("https://api.sarvam.ai/text-to-speech", {
      method: "POST",
      signal: AbortSignal.timeout(20000),
      headers: {
        "api-subscription-key": key,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        inputs: [parsed.data.text],
        target_language_code: providerCode(parsed.data.language),
        speaker,
        model: "bulbul:v3",
        speech_sample_rate: 22050,
      }),
    });
  } catch {
    return Response.json(
      { error: "network", message: "The voice service did not answer." },
      { status: 502 },
    );
  }
  if (!response.ok)
    return Response.json(
      { error: "network", message: "The voice service did not answer." },
      { status: 502 },
    );

  const payload = (await response.json().catch(() => null)) as {
    audios?: string[];
  } | null;
  const audio = z.string().min(1).safeParse(payload?.audios?.[0]);
  if (!audio.success)
    return Response.json(
      { error: "network", message: "The voice service returned no audio." },
      { status: 502 },
    );

  const bytes = Uint8Array.from(atob(audio.data), (char) => char.charCodeAt(0));
  return new Response(bytes, {
    headers: { "Content-Type": "audio/wav", "Cache-Control": "no-store" },
  });
}
