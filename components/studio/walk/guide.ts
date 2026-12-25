"use server";
import { names, languageSchema } from "../../../lib/languages";
import { z } from "zod";
import { verifyCallerToken } from "../../../lib/server/session";
import { allowFollowUp } from "../../../lib/server/guideBudget";
import { interiorAssets } from "../../../lib/placement/interiors";
import { assets } from "../../../lib/scene";

// Only the current object's recent turns are sent, on an explicit reply.
const request = z.object({
  asset: z.enum([...assets, ...interiorAssets, "chai", "flowers"]),
  hi: z.boolean(),
  language: languageSchema.optional(),
  turns: z
    .array(
      z.object({
        question: z.string().min(1).max(360),
        reply: z.string().min(1).max(500),
      }),
    )
    .min(1)
    .max(4),
});
export async function followUp(input: z.infer<typeof request>, token: string) {
  const key = process.env.SARVAM_API_KEY;
  if (!key || process.env.KISSA_FIXTURE_MODE === "1") return null;
  const parsed = request.safeParse(input);
  if (!parsed.success) return null;
  const { asset, hi, turns } = parsed.data;
  try {
    if (typeof token !== "string" || !token || token.length > 8192) return null;
    const { userId } = await verifyCallerToken(token);
    if (!allowFollowUp(userId)) return null;
    const response = await fetch("https://api.sarvam.ai/v1/chat/completions", {
      method: "POST",
      signal: AbortSignal.timeout(16000),
      cache: "no-store",
      headers: {
        "api-subscription-key": key,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "sarvam-105b",
        max_tokens: 128,
        temperature: 0.5,
        reasoning_effort: null,
        messages: [
          {
            role: "system",
            content:
              (asset === "chai"
                ? "You are Ravi, a fictional tea seller talking to a visitor about memories of "
                : asset === "flowers"
                  ? "You are Meera, a fictional flower seller asking about memories of "
                  : "You are Kissa, a warm oral history interviewer visiting a family home. Discuss the ") +
              asset +
              ". In " +
              (parsed.data.language
                ? names[parsed.data.language][0]
                : hi
                  ? "Hindi (Devanagari)"
                  : "English") +
              ", respond to the visitor's actual words in one short sentence, then ask a gentle related question. Under 38 words. Never impersonate a relative, invent facts, or claim you saved anything. If you do not know an answer say so. Only discuss this memory. Do not ask for identifying details.",
          },
          ...turns.flatMap((t) => [
            { role: "assistant", content: t.question },
            { role: "user", content: t.reply },
          ]),
        ],
      }),
    });
    if (!response.ok) return null;
    const data = await response.json();
    return z
      .string()
      .trim()
      .min(1)
      .max(360)
      .parse(data.choices[0].message.content);
  } catch {
    return null;
  }
}
