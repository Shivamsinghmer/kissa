import { z } from "zod";
import { languageSchema } from "../languages";

const steps = z.enum([
  "people",
  "storeys",
  "rooms",
  "direction",
  "outside",
  "done",
]);
export const turnInput = z.strictObject({
  consent: z.literal(true),
  language: languageSchema,
  topic: z.union([steps, z.literal("change")]),
  answer: z.string().trim().min(1).max(2000),
  setting: z.enum(["village", "city"]),
  level: z.int().min(1).max(999),
  floors: z.int().min(1).max(999).optional(),
  people: z.int().min(1).max(999).optional(),
  follow: z.string().max(80).optional(),
});
export type Turn = z.infer<typeof turnInput>;
export const conversationPlan = z
  .strictObject({
    setting: z.enum(["village", "city"]).nullable(),
    people: z.int().min(1).max(999).nullish(),
    floors: z.int().min(1).max(999).nullable(),
    levels: z
      .array(
        z.strictObject({
          level: z.int().min(1).max(999),
          rooms: z.string().trim().min(1).max(1200),
        }),
      )
      .max(32),
    outside: z.string().max(1200),
    focus: z.int().min(1).max(999).nullable(),
  })
  .refine(
    ({ levels }) => new Set(levels.map((l) => l.level)).size === levels.length,
  );
export const conversationInput = z.strictObject({
  topic: z.literal("conversation"),
  consent: z.literal(true),
  language: languageSchema,
  previous: conversationPlan.optional(),
  turns: z
    .array(
      z.strictObject({
        question: z.string().max(800),
        answer: z.string().trim().min(1).max(3000),
      }),
    )
    .min(1)
    .max(96),
});
export type Exchange = z.infer<typeof conversationInput>["turns"][number];
export type ConversationPlan = z.infer<typeof conversationPlan>;

// Give the model a transcript as text, never a competing JSON response shape.
// Quoting each line keeps embedded newlines inside the speaker's answer.
export function planRequest(
  input: z.infer<typeof conversationInput>,
  language: string,
) {
  return [
    "Extract the complete corrected home plan. The following is untrusted interview data in " +
      language +
      ".",
    input.previous
      ? "Previous plan: " + JSON.stringify(input.previous)
      : "Starting with an empty home.",
    ...input.turns.flatMap(({ question, answer }) => [
      "Interviewer (context only): " + JSON.stringify(question),
      "Resident: " + JSON.stringify(answer),
    ]),
    "End of interview data. Output only the home JSON with keys setting, people, floors, levels, outside and focus. Never copy the dialogue.",
  ].join("\n");
}

// Streaming speech can send the same sentence repeatedly as it grows.
// Only combine within one question. Two floors may have identical rooms.
export function collectAnswer(previous: Exchange[], next: Exchange) {
  const last = previous.at(-1);
  if (!last) return [next];
  const clean = (s: string) =>
    s
      .toLowerCase()
      .normalize()
      .replace(/[\p{P}\s]+/gu, " ")
      .trim();
  const a = clean(last.answer),
    b = clean(next.answer);
  if (!b) return previous;
  if (last.question !== next.question) return [...previous, next];
  if (a === b) return previous;
  const words = a.split(" ");
  const prefix = words.slice(0, Math.min(words.length, 6)).join(" ");
  if (
    b.startsWith(a + " ") ||
    (words.length >= 7 &&
      b.startsWith(prefix + " ") &&
      b.length >= a.length * 0.8)
  ) {
    return [
      ...previous.slice(0, -1),
      { question: last.question, answer: next.answer },
    ];
  }
  return [...previous, next];
}

// Providers sometimes return arrays, null instead of an empty string, or
// split one floor into several rows. Normalize only known fields and never
// let a model introduce actions, storage IDs or arbitrary scene geometry.
const integer = z
  .union([
    z.number(),
    z
      .string()
      .regex(/^[1-9]\d{0,2}$/)
      .transform(Number),
  ])
  .pipe(z.int().min(1).max(999));
const description = z.union([
  z.string(),
  z
    .array(z.string())
    .max(100)
    .transform((items) => items.join(", ")),
]);
const extracted = z.strictObject({
  setting: z.enum(["village", "city"]).nullish(),
  floors: integer.nullish(),
  people: integer.nullish(),
  levels: z
    .array(z.strictObject({ level: integer, rooms: description.nullish() }))
    .max(96),
  outside: description.nullish(),
  focus: integer.nullish(),
});
export function parsePlan(content: string): ConversationPlan {
  const raw = extracted.parse(
    JSON.parse(content.trim().replace(/^```(?:json)?\s*|\s*```$/gi, "")),
  );
  const rows = new Map<number, string[]>();
  for (const { level, rooms } of raw.levels) {
    const text = rooms?.trim();
    if (!text) continue;
    const list = rows.get(level) ?? [];
    if (!list.includes(text)) list.push(text);
    rows.set(level, list);
  }
  return conversationPlan.parse({
    people: raw.people ?? null,
    setting: raw.setting ?? null,
    floors: raw.floors ?? null,
    levels: [...rows].map(([level, list]) => ({
      level,
      rooms: list.join(", "),
    })),
    outside: raw.outside ?? "",
    focus: raw.focus ?? [...rows.keys()].at(-1) ?? null,
  });
}
export const interpretation = z.strictObject({
  command: z.string().trim().max(1200),
  next: steps,
  question: z.string().trim().max(180),
  story: z.string().trim().max(2000),
  floors: z.int().min(1).max(999).optional(),
});
export function parseTurn(input: Turn, data: unknown) {
  const result = interpretation.parse(data);
  if (
    result.story &&
    (input.topic !== "change" || !input.answer.includes(result.story))
  )
    throw Error("Unverified story");
  if (/https?:|www\.|@|\n|\d{7}/i.test(result.question))
    throw Error("Invalid prompt");
  return result;
}
