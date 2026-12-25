/**
 * Captions: ask Sarvam once, keep the answer.
 *
 * A caption belongs to a story version and a language, so the same memory is
 * never translated twice and an edited story never shows an old caption. The
 * provider call is injected, which lets tests prove the cache path without a
 * network or a key.
 */
import { z } from "zod";
import { KissaError, type Language } from "../contracts/rooms";

export const captionRequestSchema = z
  .object({
    storyId: z.string().trim().min(1).max(64).optional(),
    text: z.string().trim().min(1).max(2000).optional(),
    source: z.enum(["en", "hi"]).optional(),
    target: z.enum(["en", "hi"]),
  })
  .refine((value) => Boolean(value.storyId || value.text), {
    message: "Send text or a story to caption.",
  });

const PROVIDER_LANGUAGE: Record<Language, string> = { en: "en-IN", hi: "hi-IN" };

export type CaptionStore = {
  read(storyId: string, version: number, language: Language): Promise<string | null>;
  write(storyId: string, version: number, language: Language, caption: string): Promise<void>;
};

export type CaptionResult = { caption: string; language: Language; cached: boolean };

export async function translateCaption(input: {
  text: string;
  source: Language;
  target: Language;
  key: string;
  fetchImpl?: typeof fetch;
}): Promise<string> {
  const call = input.fetchImpl ?? fetch;
  let response: Response;
  try {
    response = await call("https://api.sarvam.ai/translate", {
      method: "POST",
      signal: AbortSignal.timeout(20000),
      headers: {
        "api-subscription-key": input.key,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "sarvam-translate:v1",
        input: input.text,
        source_language_code: PROVIDER_LANGUAGE[input.source],
        target_language_code: PROVIDER_LANGUAGE[input.target],
      }),
    });
  } catch {
    throw new KissaError("network", "The caption service did not answer. Try again.");
  }
  if (!response.ok)
    throw new KissaError("network", "The caption service did not answer. Try again.");
  const payload = (await response.json().catch(() => null)) as {
    translated_text?: unknown;
  } | null;
  const caption = z.string().min(1).max(2000).safeParse(payload?.translated_text);
  if (!caption.success)
    throw new KissaError("network", "The caption service returned no text.");
  return caption.data;
}

/**
 * Cache first, then the provider. Same-language requests never leave the
 * server and are reported as cached, so a screen can say "already here".
 */
export async function captionFor(input: {
  text: string;
  source: Language;
  target: Language;
  story?: { id: string; version: number } | null;
  store?: CaptionStore | null;
  translate: (request: { text: string; source: Language; target: Language }) => Promise<string>;
}): Promise<CaptionResult> {
  if (input.source === input.target)
    return { caption: input.text, language: input.target, cached: true };

  if (input.story && input.store) {
    const hit = await input.store.read(input.story.id, input.story.version, input.target);
    if (hit) return { caption: hit, language: input.target, cached: true };
  }

  const caption = await input.translate({
    text: input.text,
    source: input.source,
    target: input.target,
  });
  if (input.story && input.store)
    await input.store.write(input.story.id, input.story.version, input.target, caption);
  return { caption, language: input.target, cached: false };
}
