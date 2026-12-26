/**
 * Offline implementation of KissaClient.
 *
 * No Supabase import, no network, no credentials: this is what the demo and
 * every test uses. Everything it cannot really do (private audio, playback)
 * fails with an "unavailable" error instead of pretending to save.
 */
import {
  DEFAULT_PREFERENCES,
  FIXTURE_OBJECTS,
  FIXTURE_QUESTION,
  FIXTURE_ROOM_ID,
  KissaError,
  type CreatedRoom,
  type Invite,
  type KissaClient,
  type Memories,
  type Language,
  type Preferences,
  type Profile,
  type Proposal,
  type Question,
  type RoomEvent,
  type RoomSummary,
  type SceneChange,
  type SceneObject,
  type SceneSnapshot,
  type SessionUser,
  type Story,
  type StoryDraft,
} from "../contracts/rooms";

type Room = {
  id: string;
  title: string;
  revision: number;
  role: "host" | "guest";
  updatedAt: string;
  objects: SceneObject[];
  history: Record<number, SceneObject[]>;
};

type Invitation = { roomId: string; expiresAt: number; used: boolean };

export type FixtureOptions = {
  /** Simulate a dead network: every call rejects with code "network". */
  offline?: boolean;
  /** Start with the demo user signed in (default true) so the demo needs no auth. */
  signedIn?: boolean;
  /** Fixed clock, for deterministic expiry tests. */
  now?: () => number;
};

const FIXTURE_USER: SessionUser = { id: "fixture-user", email: null };
const VALID_CODE = "123456";
const INVITE_TTL_MS = 24 * 60 * 60 * 1000;

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

export function createFixtureClient(options: FixtureOptions = {}): KissaClient {
  const now = options.now ?? (() => Date.now());
  let user: SessionUser | null = options.signedIn === false ? null : FIXTURE_USER;
  let profile: Profile | null = user
    ? { id: user.id, displayName: null, preferences: { ...DEFAULT_PREFERENCES } }
    : null;

  const rooms = new Map<string, Room>();
  const invitations = new Map<string, Invitation>();
  const proposals = new Map<string, Proposal>();
  const stories = new Map<string, Story>();
  const questions = new Map<string, Question>();
  // Keep a receipt even after deleting the content, as in the shared room.
  const receipts = new Map<string, { kind: string; roomId: string; target: string; id: string }>();
  function submission(request: string | undefined, kind: string, roomId: string, target: string) {
    const key = request && JSON.stringify([requireUser().id, request]);
    const prior = key ? receipts.get(key) : undefined;
    if (prior && (prior.kind !== kind || prior.roomId !== roomId || prior.target !== target))
      throw new KissaError("invalid", "This submission has changed.");
    if (prior) return { id: prior.id, retry: true };
    const id = nextId(kind);
    if (key) receipts.set(key, { kind, roomId, target, id });
    return { id, retry: false };
  }
  const roomListeners = new Set<(event: RoomEvent) => void>();
  const sessionListeners = new Set<(value: SessionUser | null) => void>();
  let counter = 0;

  const nextId = (prefix: string) => `${prefix}-${(counter += 1)}`;
  const stamp = () => new Date(now()).toISOString();
  const emit = (kind: RoomEvent["kind"], roomId: string, revision: number) => {
    for (const listener of roomListeners) listener({ kind, roomId, revision });
  };
  const emitSession = () => {
    for (const listener of sessionListeners)
      listener(user ? { ...user } : null);
  };

  const demoObjects: SceneObject[] = [
    { id: FIXTURE_OBJECTS.neem, asset: "neem", x: 0, z: 0, rotation: 0 },
    { id: FIXTURE_OBJECTS.bedOne, asset: "charpai", x: -1, z: 0.5, rotation: 0 },
    { id: FIXTURE_OBJECTS.bedTwo, asset: "charpai", x: 1, z: 0.5, rotation: 0 },
  ];
  rooms.set(FIXTURE_ROOM_ID, {
    id: FIXTURE_ROOM_ID,
    title: "Demo courtyard",
    revision: 1,
    role: "host",
    updatedAt: stamp(),
    objects: demoObjects,
    history: { 1: clone(demoObjects) },
  });
  questions.set("q-1", {
    id: "q-1",
    roomId: FIXTURE_ROOM_ID,
    objectId: FIXTURE_OBJECTS.neem,
    text: FIXTURE_QUESTION,
    answer: null,
    createdAt: stamp(),
  });

  const requireUser = () => {
    if (!user) throw new KissaError("unauthenticated", "Sign in to continue.");
    return user;
  };

  const requireRoom = (roomId: string) => {
    requireUser();
    const room = rooms.get(roomId);
    if (!room) throw new KissaError("not_found", "That room does not exist.");
    return room;
  };

  const requireObject = (room: Room, objectId: string) => {
    if (!room.objects.some((object) => object.id === objectId))
      throw new KissaError("not_found", "That object is not in this room.");
  };

  const snapshot = (room: Room): SceneSnapshot => ({
    roomId: room.id,
    revision: room.revision,
    objects: clone(room.objects),
  });

  const client: KissaClient = {
    mode: "fixture",

    async requestSignIn(email: string) {
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))
        throw new KissaError("invalid", "Enter a valid email address.");
      return { sent: true };
    },

    async verifyCode(email: string, code: string) {
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))
        throw new KissaError("invalid", "Enter a valid email address.");
      if (code !== VALID_CODE)
        throw new KissaError("invalid", "That code did not match.");
      user = { id: FIXTURE_USER.id, email };
      profile = {
        id: user.id,
        displayName: null,
        preferences: { ...DEFAULT_PREFERENCES },
      };
      emitSession();
      return { ...user };
    },

    async signOut() {
      user = null;
      profile = null;
      emitSession();
    },

    onSessionChange(observer: (value: SessionUser | null) => void) {
      sessionListeners.add(observer);
      observer(user ? { ...user } : null);
      return () => {
        sessionListeners.delete(observer);
      };
    },

    async getProfile() {
      requireUser();
      return profile ? clone(profile) : null;
    },

    async updatePreferences(preferences: Partial<Preferences>) {
      const current = requireUser();
      profile = {
        id: current.id,
        displayName: profile?.displayName ?? null,
        preferences: {
          ...(profile?.preferences ?? DEFAULT_PREFERENCES),
          ...preferences,
        },
      };
      return clone(profile);
    },

    async getMyRooms() {
      requireUser();
      return [...rooms.values()].map<RoomSummary>((room) => ({
        id: room.id,
        title: room.title,
        revision: room.revision,
        role: room.role,
        updatedAt: room.updatedAt,
      }));
    },

    async createRoom(title: string) {
      requireUser();
      const trimmed = title.trim();
      if (trimmed.length < 1 || trimmed.length > 120)
        throw new KissaError(
          "invalid",
          "Give the room a title of 1 to 120 characters.",
        );
      const id = nextId("room");
      rooms.set(id, {
        id,
        title: trimmed,
        revision: 0,
        role: "host",
        updatedAt: stamp(),
        objects: [],
        history: { 0: [] },
      });
      return { id, title: trimmed, revision: 0 } satisfies CreatedRoom;
    },

    async createInvite(roomId: string) {
      const room = requireRoom(roomId);
      if (room.role !== "host")
        throw new KissaError("denied", "Only the host can invite people.");
      const token = nextId("invite");
      const expiresAt = now() + INVITE_TTL_MS;
      invitations.set(token, { roomId, expiresAt, used: false });
      return {
        token,
        url: `http://127.0.0.1:3000/join/${token}`,
        expiresAt: new Date(expiresAt).toISOString(),
      } satisfies Invite;
    },

    async joinRoom(token: string) {
      requireUser();
      if (token === "expired-token")
        throw new KissaError("invite_expired", "That invitation has expired.");
      if (token === "used-token")
        throw new KissaError("invite_used", "That invitation was already used.");
      if (token === "denied-token")
        throw new KissaError("denied", "You are not allowed to join this room.");
      const invitation = invitations.get(token);
      if (!invitation)
        throw new KissaError("not_found", "That invitation does not exist.");
      if (invitation.used)
        throw new KissaError("invite_used", "That invitation was already used.");
      if (invitation.expiresAt <= now())
        throw new KissaError("invite_expired", "That invitation has expired.");
      invitation.used = true;
      const room = rooms.get(invitation.roomId);
      if (!room) throw new KissaError("not_found", "That room does not exist.");
      room.role = "guest";
      return { roomId: room.id };
    },

    async getScene(roomId: string) {
      return snapshot(requireRoom(roomId));
    },

    async proposeScene(
      roomId: string,
      baseRevision: number,
      changes: SceneChange[],
    ) {
      const room = requireRoom(roomId);
      if (!Array.isArray(changes) || changes.length === 0)
        throw new KissaError("invalid", "A proposal needs at least one change.");
      if (baseRevision !== room.revision)
        throw new KissaError(
          "stale_revision",
          "The room moved on. Reload the scene before proposing again.",
        );
      for (const change of changes) requireObject(room, change.id);
      const proposal: Proposal = {
        id: nextId("proposal"),
        roomId,
        baseRevision,
        changes: clone(changes),
        status: "pending",
      };
      proposals.set(proposal.id, proposal);
      emit("proposal", roomId, room.revision);
      return clone(proposal);
    },

    async reviewProposal(
      roomId: string,
      proposalId: string,
      decision: "accept" | "discard",
    ) {
      const room = requireRoom(roomId);
      const proposal = proposals.get(proposalId);
      if (!proposal || proposal.roomId !== roomId)
        throw new KissaError("not_found", "That proposal does not exist.");
      if (proposal.status !== "pending") return snapshot(room);
      if (decision === "discard") {
        proposal.status = "discarded";
        emit("proposal", roomId, room.revision);
        return snapshot(room);
      }
      if (proposal.baseRevision !== room.revision)
        throw new KissaError(
          "stale_revision",
          "That preview is out of date. Ask for a new one.",
        );
      const next = clone(room.objects);
      for (const change of proposal.changes) {
        const target = next.find((object) => object.id === change.id);
        if (!target)
          throw new KissaError("not_found", `No object with id ${change.id}.`);
        if (typeof change.x === "number") target.x = change.x;
        if (typeof change.z === "number") target.z = change.z;
        if (typeof change.rotation === "number") target.rotation = change.rotation;
      }
      room.objects = next;
      room.revision += 1;
      room.history[room.revision] = clone(next);
      room.updatedAt = stamp();
      proposal.status = "accepted";
      emit("scene", roomId, room.revision);
      return snapshot(room);
    },

    async undoScene(roomId: string, baseRevision: number) {
      const room = requireRoom(roomId);
      const target = room.history[baseRevision];
      if (!target)
        throw new KissaError(
          "stale_revision",
          "That revision is not available to undo.",
        );
      room.objects = clone(target);
      room.revision += 1;
      room.history[room.revision] = clone(target);
      room.updatedAt = stamp();
      emit("scene", roomId, room.revision);
      return snapshot(room);
    },

    subscribeToRoom(roomId: string, onEvent: (event: RoomEvent) => void) {
      const listener = (event: RoomEvent) => {
        if (event.roomId === roomId) onEvent(event);
      };
      roomListeners.add(listener);
      return () => {
        roomListeners.delete(listener);
      };
    },

    async getMemories(roomId: string, objectId: string) {
      const room = requireRoom(roomId);
      requireObject(room, objectId);
      return {
        stories: [...stories.values()].filter(
          (story) => story.roomId === roomId && story.objectId === objectId,
        ),
        questions: [...questions.values()].filter(
          (question) =>
            question.roomId === roomId && question.objectId === objectId,
        ),
      } satisfies Memories;
    },

    async addStory(roomId: string, objectId: string, draft: StoryDraft) {
      const room = requireRoom(roomId);
      requireObject(room, objectId);
      const text = draft.text.trim();
      if (!text) throw new KissaError("invalid", "Write the memory first.");
      const receipt = submission(draft.requestId, "story", roomId, objectId);
      const story: Story = {
        id: receipt.id,
        roomId,
        objectId,
        text,
        language: draft.language ?? "en",
        audioRef: draft.audioRef ?? null,
        createdAt: stamp(),
      };
      const previous = stories.get(story.id);
      if (receipt.retry) {
        if (!previous || previous.roomId !== roomId || previous.objectId !== objectId ||
            previous.text !== text || previous.language !== story.language ||
            previous.audioRef !== story.audioRef)
          throw new KissaError("invalid", "This submission has changed.");
        return clone(previous);
      }
      stories.set(story.id, story);
      emit("memories", roomId, room.revision);
      return clone(story);
    },

    async addQuestion(roomId: string, objectId: string, text: string, language: Language = "en", requestId?: string) {
      const room = requireRoom(roomId);
      requireObject(room, objectId);
      const trimmed = text.trim();
      if (!trimmed) throw new KissaError("invalid", "Write the question first.");
      const receipt = submission(requestId, "question", roomId, objectId);
      const question: Question = {
        id: receipt.id,
        language,
        answers: [],
        roomId,
        objectId,
        text: trimmed,
        answer: null,
        createdAt: stamp(),
      };
      const previous = questions.get(question.id);
      if (receipt.retry) {
        if (!previous || previous.roomId !== roomId || previous.objectId !== objectId ||
            previous.text !== trimmed || previous.language !== language)
          throw new KissaError("invalid", "This submission has changed.");
        return clone(previous);
      }
      questions.set(question.id, question);
      emit("memories", roomId, room.revision);
      return clone(question);
    },

    async answerQuestion(roomId: string, questionId: string, text: string, language: Language = "en", requestId?: string) {
      const room = requireRoom(roomId);
      const question = questions.get(questionId);
      if (!question || question.roomId !== roomId)
        throw new KissaError("not_found", "That question does not exist.");
      const trimmed = text.trim();
      if (!trimmed) throw new KissaError("invalid", "Write the answer first.");
      const receipt = submission(requestId, "answer", roomId, questionId);
      const previous = question.answers?.find((a) => a.id === receipt.id);
      if (receipt.retry) {
        if (!previous || previous.text !== trimmed || previous.language !== language)
          throw new KissaError("invalid", "This submission has changed.");
        return clone(question);
      }
      const history = question.answers ?? (question.answer ? [question.answer] : []);
      question.answer = {
        id: receipt.id,
        questionId,
        text: trimmed,
        language,
        createdAt: stamp(),
      };
      question.answers = [...history, question.answer];
      emit("memories", roomId, room.revision);
      return clone(question);
    },

    async deleteStory(roomId: string, storyId: string) {
      const room = requireRoom(roomId);
      const story = stories.get(storyId);
      if (!story || story.roomId !== roomId)
        throw new KissaError("not_found", "That story does not exist.");
      stories.delete(storyId);
      emit("memories", roomId, room.revision);
      return { deleted: true };
    },

    async uploadRecording() {
      throw new KissaError(
        "unavailable",
        "Private audio storage is not connected yet.",
      );
    },

    async getPlaybackUrl() {
      throw new KissaError(
        "unavailable",
        "Playback needs private storage, which is not connected yet.",
      );
    },
  };

  if (!options.offline) return client;

  const deadNetwork: KissaClient = {
    ...client,
    async requestSignIn() {
      throw new KissaError("network", "Could not reach the server. Try again.");
    },
    async verifyCode() {
      throw new KissaError("network", "Could not reach the server. Try again.");
    },
    async signOut() {
      throw new KissaError("network", "Could not reach the server. Try again.");
    },
    async getProfile() {
      throw new KissaError("network", "Could not reach the server. Try again.");
    },
    async updatePreferences() {
      throw new KissaError("network", "Could not reach the server. Try again.");
    },
    async getMyRooms() {
      throw new KissaError("network", "Could not reach the server. Try again.");
    },
    async createRoom() {
      throw new KissaError("network", "Could not reach the server. Try again.");
    },
    async createInvite() {
      throw new KissaError("network", "Could not reach the server. Try again.");
    },
    async joinRoom() {
      throw new KissaError("network", "Could not reach the server. Try again.");
    },
    async getScene() {
      throw new KissaError("network", "Could not reach the server. Try again.");
    },
    async proposeScene() {
      throw new KissaError("network", "Could not reach the server. Try again.");
    },
    async reviewProposal() {
      throw new KissaError("network", "Could not reach the server. Try again.");
    },
    async undoScene() {
      throw new KissaError("network", "Could not reach the server. Try again.");
    },
    async getMemories() {
      throw new KissaError("network", "Could not reach the server. Try again.");
    },
    async addStory() {
      throw new KissaError("network", "Could not reach the server. Try again.");
    },
    async addQuestion() {
      throw new KissaError("network", "Could not reach the server. Try again.");
    },
    async answerQuestion() {
      throw new KissaError("network", "Could not reach the server. Try again.");
    },
    async deleteStory() {
      throw new KissaError("network", "Could not reach the server. Try again.");
    },
    async uploadRecording() {
      throw new KissaError("network", "Could not reach the server. Try again.");
    },
    async getPlaybackUrl() {
      throw new KissaError("network", "Could not reach the server. Try again.");
    },
  };
  return deadNetwork;
}
