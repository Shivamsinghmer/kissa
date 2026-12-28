import type { ObjectMemories, Question } from "./types";

export function questionReplies(question: Question) {
  return question.answers ?? (question.answer ? [question.answer] : []);
}

function addedIds(previous: readonly { id: string }[], current: readonly { id: string }[]) {
  const existing = new Set(previous.map(({ id }) => id));
  return new Set(current.map(({ id }) => id).filter((id) => !existing.has(id)));
}

export function findNewMemories(previous: ObjectMemories, current: ObjectMemories) {
  return {
    stories: addedIds(previous.stories, current.stories),
    questions: addedIds(previous.questions, current.questions),
    replies: addedIds(previous.questions.flatMap(questionReplies), current.questions.flatMap(questionReplies)),
  };
}

export type NewMemoryIds = ReturnType<typeof findNewMemories>;
