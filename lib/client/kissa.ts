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
  type ErrorCode,
  type KissaClient,
  type Memories,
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

let cached: SupabaseBundle | null = null;

export async function supabase() {
  if (!cached) cached = await loadSupabase();
  return cached.client;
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

export async function accessToken() {
  const client = await supabase();
  const { data } = await client.auth.getSession();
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
  init: { method?: string; body?: unknown } = {},
): Promise<T> {
  const token = await accessToken();
  const response = await fetch(path, {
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
      const client = await supabase();
      const { data, error } = await client
        .from("rooms")
        .select("id,title,revision,created_at")
        .order("created_at", { ascending: false });
      if (error) throw toKissaError(error);
      return (data ?? []).map<RoomSummary>((row) => ({
        id: String(row.id),
        title: String(row.title),
        revision: Number(row.revision ?? 0),
        role: "host" as const,
        updatedAt: String(row.created_at ?? new Date().toISOString()),
      }));
    },

    async createRoom(title: string) {
      const trimmed = title.trim();
      if (trimmed.length < 1 || trimmed.length > 120)
        throw new KissaError(
          "invalid",
          "Give the room a title of 1 to 120 characters.",
        );
      const client = await supabase();
      const { data, error } = await client
        .from("rooms")
        .insert({ title: trimmed })
        .select("id,title,revision")
        .single();
      if (error) throw toKissaError(error);
      return {
        id: String(data.id),
        title: String(data.title),
        revision: Number(data.revision ?? 0),
      } satisfies CreatedRoom;
    },

    async createInvite() {
      return unavailable("Invitations");
    },

    async joinRoom() {
      return unavailable("Joining by invitation");
    },

    async getScene(roomId: string) {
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

    async proposeScene() {
      return unavailable("Shared proposals");
    },

    async reviewProposal() {
      return unavailable("Approving a proposal");
    },

    async undoScene() {
      return unavailable("Undo on the server");
    },

    subscribeToRoom(roomId: string, onEvent: (event: RoomEvent) => void) {
      let stop = () => {};
      void supabase()
        .then((client) => {
          stop = subscribeToRoomEvents(client, roomId, onEvent);
        })
        .catch(() => {});
      return () => stop();
    },

    async getMemories(roomId: string, objectId: string) {
      return routeCall<Memories>(
        "/api/rooms/" +
          encodeURIComponent(roomId) +
          "/memories?objectId=" +
          encodeURIComponent(objectId),
      );
    },

    async addStory(roomId: string, objectId: string, draft: StoryDraft) {
      return routeCall<Story>(
        "/api/rooms/" + encodeURIComponent(roomId) + "/memories/stories",
        {
          method: "POST",
          body: {
            objectId,
            text: draft.text,
            language: draft.language,
            audioRef: draft.audioRef ?? null,
          },
        },
      );
    },

    async addQuestion(roomId: string, objectId: string, text: string) {
      return routeCall<Question>(
        "/api/rooms/" + encodeURIComponent(roomId) + "/memories/questions",
        { method: "POST", body: { objectId, text, language: "en" } },
      );
    },

    async answerQuestion(
      roomId: string,
      questionId: string,
      text: string,
    ) {
      return routeCall<Question>(
        "/api/rooms/" +
          encodeURIComponent(roomId) +
          "/memories/questions/" +
          encodeURIComponent(questionId),
        { method: "POST", body: { text, language: "en" } },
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
