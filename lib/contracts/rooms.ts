/**
 * Shared data contract between the screens and the backend.
 *
 * Nothing here imports Supabase, Next or React: the fixture client and the
 * live client both implement this interface, and tests can use it offline.
 * Names match CONTRIBUTING.md ("Proposed client calls") so the other three
 * branches can import without an adapter.
 */

import type { Language } from "../languages";
export type { Language };

export type ClientMode = "fixture" | "live";

export type Preferences = {
  interface: Language;
  speech: Language;
  captions: Language;
  prompt: Language;
};

export type Profile = {
  id: string;
  displayName: string | null;
  preferences: Preferences;
};

export type SessionUser = {
  id: string;
  email: string | null;
};

export type RoomRole = "host" | "guest";

export type RoomSummary = {
  id: string;
  title: string;
  revision: number;
  role: RoomRole;
  updatedAt: string;
};

export type CreatedRoom = {
  id: string;
  title: string;
  revision: number;
};

export type SceneObject = {
  id: string;
  asset: string;
  x: number;
  z: number;
  rotation: number;
};

export type SceneSnapshot = {
  roomId: string;
  revision: number;
  objects: SceneObject[];
};

export type SceneChange = {
  id: string;
  x?: number;
  z?: number;
  rotation?: number;
};

export type ProposalStatus = "pending" | "accepted" | "discarded";

export type Proposal = {
  id: string;
  roomId: string;
  baseRevision: number;
  changes: SceneChange[];
  status: ProposalStatus;
};

export type Story = {
  id: string;
  roomId: string;
  objectId: string;
  text: string;
  language: Language;
  audioRef: string | null;
  isMine?: boolean;
  createdAt: string;
};

export type Answer = {
  id: string;
  questionId: string;
  text: string;
  language: Language;
  createdAt: string;
};

export type Question = {
  id: string;
  roomId: string;
  objectId: string;
  text: string;
  language?: Language;
  answers?: Answer[];
  /** Latest reply for older cards. */
  answer: Answer | null;
  createdAt: string;
};

export type Memories = {
  audio?: { consent: boolean };
  stories: Story[];
  questions: Question[];
};

export type StoryDraft = {
  /** Local session guard for multi-object approvals. Never sent to the server. */
  expectedMemberId?: string;
  requestId?: string;
  text: string;
  language: Language;
  audioRef?: string | null;
};

export type Invite = {
  token: string;
  url: string;
  expiresAt: string;
};

export type RoomEvent = {
  kind: "scene" | "proposal" | "memories";
  roomId: string;
  revision: number;
};

export type ErrorCode =
  | "unauthenticated"
  | "denied"
  | "not_found"
  | "invite_expired"
  | "invite_used"
  | "stale_revision"
  | "network"
  | "unavailable"
  | "invalid";

/** One error shape for every call, so a failed save can never look like a success. */
export class KissaError extends Error {
  readonly code: ErrorCode;

  constructor(code: ErrorCode, message: string) {
    super(message);
    this.name = "KissaError";
    this.code = code;
  }
}

export function isKissaError(value: unknown, code?: ErrorCode) {
  return value instanceof KissaError && (!code || value.code === code);
}

export type Unsubscribe = () => void;

export type KissaClient = {
  readonly mode: ClientMode;

  // Identity
  requestSignIn(email: string): Promise<{ sent: true }>;
  signInWithPassword?(email: string, password: string): Promise<SessionUser>;
  verifyCode(email: string, code: string): Promise<SessionUser>;
  signOut(): Promise<void>;
  onSessionChange(observer: (user: SessionUser | null) => void): Unsubscribe;
  getProfile(): Promise<Profile | null>;
  updatePreferences(preferences: Partial<Preferences>): Promise<Profile>;

  // Rooms and invitations
  getMyRooms(): Promise<RoomSummary[]>;
  createRoom(title: string): Promise<CreatedRoom>;
  createInvite(roomId: string): Promise<Invite>;
  joinRoom(token: string): Promise<{ roomId: string }>;

  // Scene
  getScene(roomId: string): Promise<SceneSnapshot>;
  proposeScene(
    roomId: string,
    baseRevision: number,
    changes: SceneChange[],
  ): Promise<Proposal>;
  reviewProposal(
    roomId: string,
    proposalId: string,
    decision: "accept" | "discard",
  ): Promise<SceneSnapshot>;
  undoScene(roomId: string, baseRevision: number): Promise<SceneSnapshot>;
  subscribeToRoom(
    roomId: string,
    onEvent: (event: RoomEvent) => void,
  ): Unsubscribe;

  // Memories
  getMemories(roomId: string, objectId: string, signal?: AbortSignal): Promise<Memories>;
  addStory(roomId: string, objectId: string, draft: StoryDraft): Promise<Story>;
  addQuestion(roomId: string, objectId: string, text: string, language?: Language, requestId?: string): Promise<Question>;
  answerQuestion(
    roomId: string,
    questionId: string,
    text: string,
    language?: Language,
    requestId?: string,
  ): Promise<Question>;
  deleteStory(roomId: string, storyId: string): Promise<{ deleted: true }>;

  // Storage: gated until consent and private buckets exist.
  setAudioConsent?(roomId: string, consent: boolean): Promise<{ consent: boolean }>;
  uploadRecording(
    roomId: string,
    objectId: string,
    blob: Blob,
    consent: boolean,
  ): Promise<{ audioRef: string }>;
  getPlaybackUrl(roomId: string, storyId: string): Promise<{ url: string }>;
};

export const DEFAULT_PREFERENCES: Preferences = {
  interface: "en",
  speech: "hi",
  captions: "en",
  prompt: "hi",
};

/** Shared fixture vocabulary from CONTRIBUTING.md: same IDs in every test. */
export const FIXTURE_ROOM_ID = "demo-home";
export const FIXTURE_OBJECTS = {
  neem: "neem-1",
  bedOne: "bed-1",
  bedTwo: "bed-2",
} as const;
export const FIXTURE_QUESTION = "Who planted it?";
