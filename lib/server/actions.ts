/**
 * What a person may do with one object, right now.
 *
 * The panel should not guess: the same object offers different controls to the
 * contributor who wrote a memory than to a guest who has only heard it. The
 * rules live here so the route, the tests and the panel agree.
 */
export type ContextualAction =
  | "add_story"
  | "ask_question"
  | "answer_question"
  | "listen"
  | "translate"
  | "delete_story";

export type ObjectActions = {
  objectId: string;
  objectKnown: boolean;
  checkedAgainst: "objects" | "legacy_scene";
  stories: number;
  deletableStoryIds: string[];
  openQuestionId: string | null;
  actions: ContextualAction[];
};

export function contextualActions(input: {
  objectId: string;
  objectKnown: boolean;
  callerId: string;
  stories: { id: string; authorId: string; audioRef: string | null }[];
  questions: { id: string; answered: boolean }[];
}): ObjectActions {
  const deletableStoryIds = input.stories
    .filter((story) => story.authorId === input.callerId)
    .map((story) => story.id);
  const open = input.questions.find((question) => !question.answered) ?? null;

  const actions: ContextualAction[] = ["add_story", "ask_question"];
  if (open) actions.push("answer_question");
  if (input.stories.some((story) => Boolean(story.audioRef))) actions.push("listen");
  if (input.stories.length > 0) actions.push("translate");
  if (deletableStoryIds.length > 0) actions.push("delete_story");

  return {
    objectId: input.objectId,
    objectKnown: input.objectKnown,
    checkedAgainst: input.objectKnown ? "objects" : "legacy_scene",
    stories: input.stories.length,
    deletableStoryIds,
    openQuestionId: open ? open.id : null,
    actions,
  };
}
