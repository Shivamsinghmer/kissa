/**
 * Validation and mapping for stories, questions and answers.
 *
 * Rows come back from Postgres with snake_case and loose types; the screens
 * use the contract in lib/contracts/rooms.ts. Keeping the mapping here means
 * the route handlers stay thin and the rules can be tested without a server.
 */
import { z } from "zod";
import { KissaError, type Answer, type Memories, type Question, type Story } from "../contracts/rooms";

export const idSchema = z.string().trim().min(1).max(64);
export const objectIdSchema = idSchema;
import {languageSchema} from "../languages";
export {languageSchema};
export const storyTextSchema = z.string().trim().min(1).max(2000);
export const questionTextSchema = z.string().trim().min(1).max(300);
export const answerTextSchema = z.string().trim().min(1).max(1000);
export const audioRefSchema = z.string().trim().min(1).max(512);

export const storyDraftSchema = z.object({
  requestId: z.uuid().optional(),
  objectId: objectIdSchema,
  text: storyTextSchema,
  language: languageSchema,
  audioRef: audioRefSchema.nullish(),
});

export const questionDraftSchema = z.object({
  requestId: z.uuid().optional(),
  objectId: objectIdSchema,
  text: questionTextSchema,
  language: languageSchema.default("en"),
});

export const answerDraftSchema = z.object({
  requestId: z.uuid().optional(),
  text: answerTextSchema,
  language: languageSchema.default("en"),
});

export type StoryRow = {
  id: string;
  room_id: string;
  object_id: string;
  body: string;
  language: string;
  audio_ref: string | null;
  version?: number | null;
  created_at: string;
};

export type QuestionRow = {
  id: string;
  room_id: string;
  object_id: string;
  body: string;
  language: string;
  created_at: string;
};

export type AnswerRow = {
  id: string;
  question_id: string;
  body: string;
  language: string;
  created_at: string;
};

/** Parse a body, or fail with the one error shape the client understands. */
export function parseBody<S extends z.ZodTypeAny>(
  schema: S,
  value: unknown,
  message: string,
): z.output<S> {
  const parsed = schema.safeParse(value);
  if (!parsed.success) throw new KissaError("invalid", message);
  return parsed.data as z.output<S>;
}

function languageOf(value: unknown) {
  return languageSchema.parse(value);
}

export function toStory(row: StoryRow): Story {
  return {
    id: String(row.id),
    roomId: String(row.room_id),
    objectId: String(row.object_id),
    text: String(row.body),
    language: languageOf(row.language),
    audioRef: row.audio_ref ? String(row.audio_ref) : null,
    createdAt: String(row.created_at),
  };
}

export function toAnswer(row: AnswerRow): Answer {
  return {
    id: String(row.id),
    questionId: String(row.question_id),
    text: String(row.body),
    language: languageOf(row.language),
    createdAt: String(row.created_at),
  };
}

// Keep the latest answer for older clients and the whole thread for new cards.
export function toQuestion(row: QuestionRow, answers: AnswerRow[]): Question {
  const mine = answers
    .filter((answer) => String(answer.question_id) === String(row.id))
    .sort((a, b) => String(a.created_at).localeCompare(String(b.created_at)));
  const latest = mine[mine.length - 1];
  return {
    id: String(row.id),
    roomId: String(row.room_id),
    objectId: String(row.object_id),
    text: String(row.body),
    language: languageOf(row.language),
    answers: mine.map(toAnswer),
    answer: latest ? toAnswer(latest) : null,
    createdAt: String(row.created_at),
  };
}

export function groupMemories(
  stories: StoryRow[],
  questions: QuestionRow[],
  answers: AnswerRow[],
): Memories {
  return {
    stories: stories.map(toStory),
    questions: questions.map((question) => toQuestion(question, answers)),
  };
}
