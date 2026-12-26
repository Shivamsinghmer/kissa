import type {
  KissaClient,
  Memories as ObjectMemories,
  Question,
  Story,
} from "../contracts/rooms";

export type { Question, Story };
export type { ObjectMemories };
export type MemoryPanelClient = Pick<KissaClient, "getMemories"> &
  Partial<Pick<KissaClient, "addStory" | "addQuestion" | "answerQuestion" |
    "setAudioConsent" | "uploadRecording" | "getPlaybackUrl" | "deleteStory">>;

export type MemorySceneObject = Readonly<{
  id: string;
  asset: "neem" | "charpai";
}>;
