import type {
  KissaClient,
  Language,
  Memories as ObjectMemories,
  Question,
  Story,
} from "../contracts/rooms";

export type { Question, Story };
export type { ObjectMemories };
export type CaptionSource = { storyId: string } | { text: string; source: Language };

export type MemoryCaptionRequest = (
  roomId: string,
  content: CaptionSource,
  target: Language,
) => Promise<{ caption: string; language: Language }>;

export type MemoryPanelClient = Pick<KissaClient, "getMemories"> & {
  captionMemory?: MemoryCaptionRequest;
} &
  Partial<Pick<KissaClient, "addStory" | "addQuestion" | "answerQuestion" |
    "setAudioConsent" | "uploadRecording" | "getPlaybackUrl" | "deleteStory" | "mode">>;

export type MemorySceneObject = Readonly<{
  id: string;
  asset: "neem" | "charpai";
}>;
