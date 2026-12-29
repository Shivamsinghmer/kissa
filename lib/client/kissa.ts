/**
 * Live implementation of KissaClient.
 *
 * The Supabase browser client is created lazily, so importing this module (or
 * the fixture module) never touches credentials and never creates a client.
 * Calls whose server routes or migrations do not exist yet reject with
 * "unavailable" instead of returning empty data that looks saved.
 */
import {
  KissaError,
  type CreatedRoom,
  type Invite,
  type ErrorCode,
  type KissaClient,
  type Memories,
  type Language,
  type Question,
  type RoomEvent,
  type RoomSummary,
  type SceneObject,
  type SceneSnapshot,
  type SessionUser,
  type Story,
  type StoryDraft,
} from "../contracts/rooms";
import { subscribeToRoomEvents } from "../realtime/room";
import type { ConfirmedLayout } from "../placement/sharedRoom";

type SupabaseBundle = Awaited<ReturnType<typeof loadSupabase>>;

async function loadSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key)
    throw new KissaError(
      "unavailable",
      "Supabase is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, or use the fixture client.",
    );
  const { createClient } = await import("@supabase/supabase-js");
  return { client: createClient(url, key) };
}

let cached: Promise<SupabaseBundle> | null = null;

export async function supabase() {
  cached ??= loadSupabase().catch((error) => {
    cached = null;
    throw error;
  });
  return (await cached).client;
}

function unavailable(what: string): never {
  throw new KissaError(
    "unavailable",
    what +
      " is not connected yet. This needs the matching server route and migration.",
  );
}

const ERROR_CODES: readonly ErrorCode[] = [
  "unauthenticated",
  "denied",
  "not_found",
  "invite_expired",
  "invite_used",
  "stale_revision",
  "network",
  "unavailable",
  "invalid",
];

export async function accessToken(expectedMemberId?: string) {
  const client = await supabase();
  const { data } = await client.auth.getSession();
  if (expectedMemberId && data.session?.user.id !== expectedMemberId) throw new KissaError("unauthenticated", "Session changed.");
  const token = data.session?.access_token;
  if (!token) throw new KissaError("unauthenticated", "Sign in to continue.");
  return token;
}

/**
 * Call a Kissa route with the caller's own token. The route repeats the
 * membership check, so a stale token gets a clear refusal rather than an
 * empty list that looks like an empty room.
 */
export async function routeCall<T>(
  path: string,
  init: { method?: string; body?: unknown; signal?: AbortSignal; expectedMemberId?: string } = {},
): Promise<T> {
  const token = await accessToken(init.expectedMemberId);
  const response = await fetch(path, {
    signal: init.signal,
    method: init.method ?? "GET",
    headers: {
      Authorization: `Bearer ${token}`,
      ...(init.body === undefined
        ? {}
        : { "Content-Type": "application/json" }),
    },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
    cache: "no-store",
  }).catch(() => {
    throw new KissaError("network", "Could not reach the server. Try again.");
  });
  const payload = (await response.json().catch(() => null)) as {
    error?: string;
    message?: string;
  } | null;
  if (!response.ok) {
    const code = ERROR_CODES.includes(payload?.error as ErrorCode)
      ? (payload?.error as ErrorCode)
      : "network";
    throw new KissaError(
      code,
      payload?.message || "The request failed. Try again.",
    );
  }
  return payload as T;
}

function toKissaError(error: {
  code?: string;
  message?: string;
  status?: number;
}) {
  if (error.code === "PGRST116" || error.status === 404)
    return new KissaError("not_found", "That item does not exist.");
  if (error.status === 401)
    return new KissaError("unauthenticated", "Sign in again.");
  if (error.status === 403 || error.code === "42501")
    return new KissaError("denied", "You do not have access to that room.");
  return new KissaError("network", error.message || "Could not reach the server.");
}

/** Legacy rooms.scene stores asset names; give each a stable id until UUIDs land. */
function fromLegacyScene(scene: unknown): SceneObject[] {
  if (!Array.isArray(scene)) return [];
  const seen = new Map<string, number>();
  const objects: SceneObject[] = [];
  scene.forEach((entry, index) => {
    if (typeof entry !== "string") return;
    const count = (seen.get(entry) ?? 0) + 1;
    seen.set(entry, count);
    objects.push({
      id: entry + "-" + count,
      asset: entry,
      x: (index % 3) - 1,
      z: Math.floor(index / 3),
      rotation: 0,
    });
  });
  return objects;
}

function layout(id: string, body: Record<string, unknown>) {
  if (process.env.NEXT_PUBLIC_KISSA_SHARED_LAYOUTS !== "1")
    return unavailable("Shared layouts");
  return routeCall<ConfirmedLayout>(
    "/api/rooms/" + encodeURIComponent(id) + "/layout",
    { method: "POST", body },
  );
}

export function createLiveClient(): KissaClient {
  return {
    mode: "live",

    async requestSignIn(email: string) {
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))
        throw new KissaError("invalid", "Enter a valid email address.");
      const client = await supabase();
      const { error } = await client.auth.signInWithOtp({
        email,
        options: {
          emailRedirectTo:
            typeof window === "undefined" ? undefined : window.location.origin + "/login",
        },
      });
      if (error) throw toKissaError(error);
      return { sent: true } as const;
    },

    async signInWithPassword(email: string, password: string) {
      const client = await supabase();
      const { data, error } = await client.auth.signInWithPassword({ email, password });
      if (error || !data.user || !data.session)
        throw new KissaError("unauthenticated", "Sign-in failed.");
      return { id: data.user.id, email: data.user.email ?? null };
    },

    async verifyCode(email: string, code: string) {
      const client = await supabase();
      const { data, error } = await client.auth.verifyOtp({
        email,
        token: code,
        type: "email",
      });
      if (error) throw toKissaError(error);
      const user = data.user;
      if (!user)
        throw new KissaError("unauthenticated", "That code did not sign in.");
      return { id: user.id, email: user.email ?? null } satisfies SessionUser;
    },

    async signOut() {
      const client = await supabase();
      const { error } = await client.auth.signOut();
      if (error) throw toKissaError(error);
    },

    onSessionChange(observer: (value: SessionUser | null) => void) {
      let cleanup = () => {};
      let active=true;
      void supabase()
        .then((client) => {
          if(!active)return;
          const { data } = client.auth.onAuthStateChange((_event, session) => {
            observer(
              session?.user
                ? { id: session.user.id, email: session.user.email ?? null }
                : null,
            );
          });
          cleanup = () => data.subscription.unsubscribe();
        })
        .catch(() => observer(null));
      return () => {active=false;cleanup()};
    },

    async getProfile() {
      return unavailable("Profile storage");
    },

    async updatePreferences() {
      return unavailable("Profile preferences");
    },

    async getMyRooms() {
      return (await routeCall<{ rooms: RoomSummary[] }>("/api/rooms")).rooms;
    },

    async createRoom(title: string) {
      return (await routeCall<{ room: CreatedRoom }>("/api/rooms", {
        method: "POST", body: { title },
      })).room;
    },

    async createInvite(roomId) {
      const result = await routeCall<{ invite: Invite }>(
        "/api/rooms/" + encodeURIComponent(roomId) + "/invites", { method: "POST" },
      );
      return result.invite;
    },

    async joinRoom(token) {
      return routeCall<{ roomId: string }>("/api/invitations/redeem", {
        method: "POST", body: { token },
      });
    },

    async getScene(roomId: string) {
      if (process.env.NEXT_PUBLIC_KISSA_SHARED_LAYOUTS === "1") {
        const data = await layout(roomId, { action: "read" });
        if ("legacy" in data)
          return { roomId: data.roomId, revision: data.revision, objects: fromLegacyScene(data.legacy) };
        return data;
      }
      const client = await supabase();
      const { data, error } = await client
        .from("rooms")
        .select("id,revision,scene")
        .eq("id", roomId)
        .single();
      if (error) throw toKissaError(error);
      return {
        roomId: String(data.id),
        revision: Number(data.revision ?? 0),
        objects: fromLegacyScene(data.scene),
      } satisfies SceneSnapshot;
    },

    async proposeScene(roomId, baseRevision, changes) {
      const saved = await layout(roomId, { action: "share", baseRevision, objects: changes });
      if (saved.roomId !== roomId || !saved.pending)
        throw new KissaError("stale_revision", "Check the room again.");
      return {
        id: saved.pending.id, roomId, changes: saved.pending.objects,
        baseRevision: saved.pending.baseRevision, status: "pending" as const,
      };
    },

    reviewProposal(roomId, id, decision) {
      return layout(roomId, { action: decision, id });
    },

    undoScene(roomId, baseRevision) {
      return layout(roomId, { action: "undo", baseRevision });
    },

    subscribeToRoom(roomId: string, onEvent: (event: RoomEvent) => void) {
      let active = true;
      let stop = () => {};
      void supabase()
        .then((client) => {
          if (active) stop = subscribeToRoomEvents(client, roomId, onEvent);
        })
        .catch(() => {});
      return () => {
        active = false;
        stop();
      };
    },

    async getMemories(roomId: string, objectId: string, signal?: AbortSignal) {
      return routeCall<Memories>(
        "/api/rooms/" +
          encodeURIComponent(roomId) +
          "/memories?objectId=" +
          encodeURIComponent(objectId),
        { signal },
      );
    },

    async addStory(roomId: string, objectId: string, draft: StoryDraft) {
      return routeCall<Story>(
        "/api/rooms/" + encodeURIComponent(roomId) + "/memories/stories",
        {
          method: "POST",
          expectedMemberId:draft.expectedMemberId,
          body: {
            objectId,
            text: draft.text,
          requestId: draft.requestId ?? crypto.randomUUID(),
            language: draft.language,
            audioRef: draft.audioRef ?? null,
          },
        },
      );
    },

    async addQuestion(roomId: string, objectId: string, text: string, language: Language = "en", requestId: string = crypto.randomUUID()) {
      return routeCall<Question>(
        "/api/rooms/" + encodeURIComponent(roomId) + "/memories/questions",
        { method: "POST", body: { objectId, text, language, requestId } },
      );
    },

    async answerQuestion(
      roomId: string,
      questionId: string,
      text: string,
      language: Language = "en",
      requestId: string = crypto.randomUUID(),
    ) {
      return routeCall<Question>(
        "/api/rooms/" +
          encodeURIComponent(roomId) +
          "/memories/questions/" +
          encodeURIComponent(questionId),
        { method: "POST", body: { text, language, requestId } },
      );
    },

    async deleteStory(roomId: string, storyId: string) {
      return routeCall<{ deleted: true }>(
        "/api/rooms/" +
          encodeURIComponent(roomId) +
          "/memories/stories/" +
          encodeURIComponent(storyId),
        { method: "DELETE" },
      );
    },

    async setAudioConsent(roomId: string, consent: boolean) {
      return routeCall<{ consent: boolean }>(
        "/api/rooms/" + encodeURIComponent(roomId) + "/audio/consent",
        { method: "POST", body: { consent } },
      );
    },

    async uploadRecording(
      roomId: string,
      objectId: string,
      blob: Blob,
      consent: boolean,
    ) {
      const token = await accessToken();
      const form = new FormData();
      form.set("objectId", objectId);
      form.set("consent", consent ? "yes" : "no");
      form.set("file", blob, "recording.m4a");
      const response = await fetch(
        "/api/rooms/" + encodeURIComponent(roomId) + "/audio",
        {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
          body: form,
        },
      ).catch(() => {
        throw new KissaError(
          "network",
          "Could not reach the server. Try again.",
        );
      });
      const payload = (await response.json().catch(() => null)) as {
        audioRef?: string;
        error?: string;
        message?: string;
      } | null;
      if (!response.ok || !payload?.audioRef) {
        const code = ERROR_CODES.includes(payload?.error as ErrorCode)
          ? (payload?.error as ErrorCode)
          : "network";
        throw new KissaError(
          code,
          payload?.message || "Could not store the recording.",
        );
      }
      return { audioRef: payload.audioRef };
    },

    async getPlaybackUrl(roomId: string, storyId: string) {
      return routeCall<{ url: string }>(
        "/api/rooms/" +
          encodeURIComponent(roomId) +
          "/audio/" +
          encodeURIComponent(storyId) +
          "/url",
      );
    },
  };
}
