import { getClient } from "../client";
import { routeCall, supabase } from "../client/kissa";
import {
  DEFAULT_PREFERENCES,
  KissaError,
  type Profile,
  type Invite,
  type RoomSummary,
  type CreatedRoom,
  type Preferences,
  type KissaClient,
  type SessionUser,
} from "../contracts/rooms";
import { languageSchema } from "../languages";
import { z } from "zod";

const schema = z.object({
  displayName: z.string().trim().min(1).max(80),
  auto: z.boolean(),
  preferences: z.object({
    interface: languageSchema,
    speech: languageSchema,
    prompt: languageSchema,
    captions: languageSchema,
  }),
});
export type Choices = z.infer<typeof schema>;
const prefix = "kissa:practice:";
const saved = "kissa:practice:settings";
const active = prefix + "session";
const guestRooms = prefix + "guest-rooms";
const guestSettings = prefix + "guest-settings";
const visiting = () => sessionStorage.getItem(active) === "guest";
function guestIds(): string[] {
  return JSON.parse(sessionStorage.getItem(guestRooms) ?? "[]");
}
export const isDemoId = (id: string) => /^practice-[a-f0-9-]{36}$/.test(id);
class RevokedInvitation extends Error {
  readonly code = "invite_revoked";
}

function withInviteLock<T>(action: () => T) {
  return navigator.locks
    ? navigator.locks.request(prefix + "redeem", action)
    : action();
}
const empty: Choices = {
  displayName: "",
  auto: true,
  preferences: DEFAULT_PREFERENCES,
};
export function readPracticeRooms(): RoomSummary[] {
  return JSON.parse(localStorage.getItem(prefix + "rooms") ?? "[]");
}
const remember = (v: Choices) => {
  if (visiting()) sessionStorage.setItem(guestSettings, JSON.stringify(v));
  else localStorage.setItem(saved, JSON.stringify(v));
};
export function entryClient(live: boolean) {
  const shared = getClient(live ? "live" : "fixture", { signedIn: false });
  // One fictional user per browser. Demo state never enters the private client.
  let current = empty;
  let identity: string | null | undefined;
  let generation = 0;
  let pendingProfile: Promise<Profile | null> | undefined;
  function reset(id: string | null) {
    identity = id;
    generation++;
    pendingProfile = undefined;
    current = empty;
  }
  function checkAccount(start: number, id: string) {
    if (start !== generation || (identity !== undefined && identity !== id))
      throw new KissaError("unauthenticated", "Account changed.");
  }
  async function profile(): Promise<Profile | null> {
    const start = generation;
    if (live) {
      const { data, error } = await (await supabase()).auth.getUser();
      if (error || !data.user)
        throw new KissaError("unauthenticated", "Sign in again.");
      checkAccount(start, data.user.id);
      const found = schema.safeParse(data.user.user_metadata?.kissa);
      current = found.success ? found.data : empty;
      return found.success ? { id: data.user.id, ...current } : null;
    }
    const p = await shared.getProfile();
    if (!p) return null;
    checkAccount(start, p.id);
    const found = schema.safeParse(
      JSON.parse(
        (visiting()
          ? sessionStorage.getItem(guestSettings)
          : localStorage.getItem(saved)) ?? "null",
      ),
    );
    current = found.success ? found.data : empty;
    return found.success ? { ...p, ...current } : null;
  }
  async function save(choices: Choices, owner = identity) {
    const start = generation;
    const parsed = schema.parse(choices);
    if (live) {
      const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
      const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
      if (!url || !key || !owner)
        throw new KissaError("unauthenticated", "Sign in again.");
      const { auth } = await supabase();
      const { data: { session } } = await auth.getSession();
      if (!session || session.user.id !== owner)
        throw new KissaError("unauthenticated", "Account changed.");
      // Verify the exact bearer used by the PUT. SDK updateUser would read
      // the active session again and could pick up another tab's account.
      const token = session.access_token;
      const { data, error } = await auth.getUser(token);
      if (error || data.user?.id !== owner)
        throw new KissaError("unauthenticated", "Account changed.");
      checkAccount(start, owner);
      const response = await fetch(url.replace(/\/+$/, "") + "/auth/v1/user", {
        method: "PUT",
        redirect: "error",
        headers: {
          apikey: key,
          Authorization: "Bearer " + token,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ data: { kissa: parsed } }),
      });
      if (!response.ok || (await response.json()).id !== owner)
        throw new KissaError("network", "Preferences unavailable.");
      checkAccount(start, owner);
      current = parsed;
      return { id: owner, ...parsed };
    }
    const p = await shared.updatePreferences(parsed.preferences);
    checkAccount(start, p.id);
    remember(parsed);
    current = parsed;
    return { ...p, ...parsed };
  }
  const client: KissaClient = {
    ...shared,
    onSessionChange(observer) {
      return shared.onSessionChange((user) => {
        const id = user?.id ?? null;
        if (id !== identity) reset(id);
        observer(user);
      });
    },
    getProfile() {
      // The provider and the page may both need the same restored profile.
      if (pendingProfile) return pendingProfile;
      const request = profile().finally(() => {
        if (pendingProfile === request) pendingProfile = undefined;
      });
      pendingProfile = request;
      return request;
    },
    async updatePreferences(p: Partial<Preferences>) {
      return save({
        ...current,
        preferences: { ...current.preferences, ...p },
      });
    },
    async getMyRooms() {
      if (live)
        return (await routeCall<{ rooms: RoomSummary[] }>("/api/rooms")).rooms;
      await shared.getProfile();
      const rooms = readPracticeRooms();
      if (!visiting()) return rooms;
      const allowed = guestIds();
      return rooms
        .filter((r) => allowed.includes(r.id))
        .map((r) => ({ ...r, role: "guest" as const }));
    },
    async createRoom(title) {
      if (live)
        return (
          await routeCall<{ room: CreatedRoom }>("/api/rooms", {
            method: "POST",
            body: { title },
          })
        ).room;
      if (visiting()) throw new KissaError("denied", "Host required");
      const draft = await shared.createRoom(title);
      const room: RoomSummary = {
        ...draft,
        id: "practice-" + crypto.randomUUID(),
        role: "host",
        updatedAt: new Date().toISOString(),
      };
      localStorage.setItem(
        prefix + "rooms",
        JSON.stringify([room, ...readPracticeRooms()]),
      );
      return room;
    },
    async createInvite(id) {
      if (live)
        return (
          await routeCall<{ invite: Invite }>(
            "/api/rooms/" + encodeURIComponent(id) + "/invites",
            { method: "POST" },
          )
        ).invite;
      if (
        !(await client.getMyRooms()).some(
          (r) => r.id === id && r.role === "host",
        )
      )
        throw new KissaError("denied", "Denied");
      const token = "practice-" + crypto.randomUUID(),
        expiresAt = new Date(Date.now() + 86400000).toISOString();
      localStorage.setItem(prefix + token, JSON.stringify({ id, expiresAt }));
      return { token, url: location.origin + "/join/" + token, expiresAt };
    },
    async joinRoom(token) {
      if (live)
        return routeCall<{ roomId: string }>("/api/invitations/redeem", {
          method: "POST",
          body: { token },
        });
      if (!isDemoId(token)) return shared.joinRoom(token);
      function redeem() {
        const key = prefix + token;
        const info = JSON.parse(localStorage.getItem(key) ?? "null");
        if (!info) throw new KissaError("not_found", "Invalid");
        if (info.revoked) throw new RevokedInvitation();
        if (info.used) throw new KissaError("invite_used", "Already used");
        if (Date.parse(info.expiresAt) <= Date.now())
          throw new KissaError("invite_expired", "Expired");
        if (!readPracticeRooms().some((r) => r.id === info.id))
          throw new KissaError("denied", "No access");
        if (!visiting() || guestIds().includes(info.id)) return { roomId: info.id as string };
        const membership = JSON.stringify([...guestIds(), info.id]);
        // Consume before granting access. Roll back a failed tab write while
        // still holding the lock, never undo a competing tab's redemption.
        localStorage.setItem(key, JSON.stringify({ ...info, used: true }));
        if (membership) {
          try {
            sessionStorage.setItem(guestRooms, membership);
          } catch (error) {
            if (navigator.locks) localStorage.setItem(key, JSON.stringify(info));
            throw error;
          }
        }
        return { roomId: info.id as string };
      }
      return withInviteLock(redeem);
    },
    async verifyCode(email, code) {
      const user = await shared.verifyCode(email, code);
      if (!live) sessionStorage.setItem(active, "yes");
      return user;
    },
    async signOut() {
      if (!live) {
        sessionStorage.removeItem(active);
        sessionStorage.removeItem(guestRooms);
        sessionStorage.removeItem(guestSettings);
      }
      await shared.signOut();
      reset(null);
    },
  };
  return {
    client,
    async deletePlace(place: RoomSummary, actor: string, includeRecordings = false) {
      const start = generation;
      checkAccount(start, actor);
      if (!actor || place.role !== "host") throw new KissaError("denied", "Owner required.");
      if (live) {
        const db = await supabase();
        const auth = await db.auth.getUser();
        if (auth.error || auth.data.user?.id !== actor) throw new KissaError("denied", "Account changed.");
        checkAccount(start, actor);
        if (includeRecordings) {
          const prepared = await db.rpc("kissa_prepare_place_audio", {
            p_room: place.id, p_revision: place.revision, p_confirm_all: true,
          });
          const files: unknown = prepared.data;
          const prefix = "rooms/" + place.id + "/";
          if (prepared.error || !Array.isArray(files) || !files.every(path =>
            typeof path === "string" && path.startsWith(prefix) &&
            /^[a-zA-Z0-9_.-]+$/.test(path.slice(prefix.length)) &&
            ![".", ".."].includes(path.slice(prefix.length))
          )) throw new KissaError("denied", "Unable to confirm the recordings.");
          for (let offset = 0; offset < files.length; offset += 100) {
            checkAccount(start, actor);
            const {error} = await db.storage.from("kissa-audio").remove(files.slice(offset, offset+100));
            if (error) throw new KissaError("network", "Recording removal interrupted.");
          }
          checkAccount(start, actor);
        }
        // The RPC rechecks ownership, revision and actual remaining files.
        const { data, error } = await db.rpc("kissa_delete_place", {
          p_room: place.id, p_revision: place.revision,
        });
        if (error) throw new KissaError("network", "Deletion unavailable.");
        if (data === "audio" || data === "changed") return data as "audio" | "changed";
        if (data !== "deleted") throw new KissaError("denied", "Owner required.");
        return "deleted" as const;
      }
      await shared.getProfile();
      return withInviteLock(() => {
        checkAccount(start, actor);
        const rooms = readPracticeRooms();
        if (!isDemoId(place.id) || visiting() || !rooms.some(r => r.id === place.id && r.role === "host"))
          throw new KissaError("denied", "Owner required.");
        const keys = Object.keys(localStorage).filter(key => {
          if (key.startsWith("kissa:memories:v1:" + place.id + ":")) return true;
          if (!key.startsWith(prefix + "practice-")) return false;
          try { return JSON.parse(localStorage.getItem(key) ?? "null")?.id === place.id; }
          catch { return false; }
        });
        localStorage.setItem(prefix + "rooms",JSON.stringify(rooms.filter(r=>r.id!==place.id)));
        localStorage.removeItem("kissa:floor-plan:v1:" + place.id);
        for (const key of keys) localStorage.removeItem(key);
        return "deleted" as const;
      });
    },
    async revokePracticeInvite(roomId: string, token: string) {
      if (live || !isDemoId(token) || !navigator.locks)
        throw new KissaError("unavailable", "Practice invitations only.");
      const rooms = await client.getMyRooms();
      if (!rooms.some((r) => r.id === roomId && r.role === "host"))
        throw new KissaError("denied", "Host required.");
      return withInviteLock(() => {
        const key = prefix + token;
        const info = JSON.parse(localStorage.getItem(key) ?? "null");
        if (info?.id !== roomId) throw new KissaError("not_found", "Invalid");
        if (info.used) throw new KissaError("invite_used", "Already used");
        // Older tabs know only the used flag. They must also refuse this link.
        localStorage.setItem(key, JSON.stringify({ ...info, revoked: true, used: true }));
      });
    },
    save,
    choices: () => current,
    // The shared client exposes email for OTP hosts and no email for anonymous
    // sessions. Practice guests have a synthetic email, so use their tab role.
    canCreate(user: SessionUser | null | undefined) {
      return !!user && (live ? !!user.email?.trim() : !visiting());
    },
    async restore() {
      if (
        !live &&
        ["yes", "guest"].includes(sessionStorage.getItem(active) ?? "")
      )
        await shared.verifyCode("demo@example.invalid", "123456");
    },
    async guest() {
      if (!live) {
        sessionStorage.setItem(active, "guest");
        await shared.verifyCode("guest@example.invalid", "123456");
        return async () => {
          if (visiting() && !guestIds().length) await client.signOut();
        };
      }
      const { auth } = await supabase();
      const existing = await auth.getSession();
      if (existing.data.session) throw new KissaError("unauthenticated", "Session changed.");
      const { data, error } = await auth.signInAnonymously();
      if (error)
        throw new KissaError("unavailable", "Guest sign in unavailable.");
      return async () => {
        const current = (await auth.getSession()).data.session?.user;
        if (current?.is_anonymous && current.id === data.user?.id)
          await auth.signOut({ scope: "local" });
      };
    },
  };
}
