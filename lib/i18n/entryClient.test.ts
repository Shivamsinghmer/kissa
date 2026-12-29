import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { DEFAULT_PREFERENCES } from "../contracts/rooms";
import { entryClient } from "./entryClient";
import { routeCall, supabase } from "../client/kissa";
import * as clients from "../client";
import type { SessionUser } from "../contracts/rooms";
vi.mock("../client/kissa", async (importOriginal) => {
  const original = await importOriginal<typeof import("../client/kissa")>();
  return { ...original, routeCall: vi.fn(), supabase: vi.fn() };
});
beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://entry.example.invalid");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "fixture");
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});
function sessionFor(id: string) {
  return async () => ({ data: { session: { user: { id }, access_token: "fixture-" + id } } });
}
it("refuses a preference write if another account takes over before the session read", async () => {
  const put = vi.fn();
  vi.stubGlobal("fetch", put);
  vi.mocked(supabase).mockResolvedValue({
    auth: { getSession: sessionFor("second") },
  } as unknown as Awaited<ReturnType<typeof supabase>>);
  await expect(entryClient(true).save({
    displayName: "Mira", auto: true, preferences: DEFAULT_PREFERENCES,
  }, "first")).rejects.toMatchObject({ code: "unauthenticated" });
  expect(put).not.toHaveBeenCalled();
});
it("drops private choices on account change and ignores a late profile after logout", async () => {
  const shared = clients.createLiveClient();
  let notify!: (user: SessionUser | null) => void;
  shared.onSessionChange = (observer) => {
    notify = observer;
    return () => {};
  };
  const source = vi.spyOn(clients, "getClient").mockReturnValue(shared);
  const api = entryClient(true);
  source.mockRestore();
  const stop = api.client.onSessionChange(() => {});
  const profile = { displayName: "Mira", auto: false, preferences: DEFAULT_PREFERENCES };
  const reply = { data: { user: { id: "a", user_metadata: { kissa: profile } } } };
  const getUser = vi.fn().mockResolvedValue(reply);
  vi.mocked(supabase).mockResolvedValue({
    auth: { getUser },
  } as unknown as Awaited<ReturnType<typeof supabase>>);
  const a = { id: "a", email: "a@example.invalid" };
  notify(a);
  await api.client.getProfile();
  notify(a);
  expect(api.choices()).toEqual(profile);
  notify({ id: "b", email: null });
  expect(api.choices().displayName).toBe("");
  notify(a);
  const pending = api.client.getProfile();
  notify(null);
  await expect(pending).rejects.toMatchObject({ code: "unauthenticated" });
  expect(api.choices().displayName).toBe("");
  stop();
});
it("restores all saved language choices in a second live client", async () => {
  const choices = {
    displayName: "Mira", auto: false,
    preferences: { interface: "hi", speech: "ta", captions: "ur", prompt: "bn" },
  } as const;
  const user = { id: "host", user_metadata: {} as unknown };
  vi.mocked(supabase).mockResolvedValue({
    auth: {
      getSession: sessionFor(user.id),
      getUser: async () => ({ data: { user } }),
    },
  } as unknown as Awaited<ReturnType<typeof supabase>>);
  vi.stubGlobal("fetch", async (_url: string, init: RequestInit) => {
    user.user_metadata = JSON.parse(String(init.body)).data;
    return Response.json(user);
  });
  const phone = entryClient(true);
  expect(await phone.client.getProfile()).toBeNull();
  await phone.save(choices, user.id);
  const laptop = entryClient(true);
  expect(await laptop.client.getProfile()).toMatchObject(choices);
  expect(laptop.choices()).toEqual(choices);
});
it("only offers creation to signed-in email hosts in live mode", () => {
  const api = entryClient(true);
  expect(api.canCreate(undefined)).toBe(false);
  expect(api.canCreate(null)).toBe(false);
  expect(api.canCreate({ id: "guest", email: null })).toBe(false);
  expect(api.canCreate({ id: "guest", email: "" })).toBe(false);
  expect(api.canCreate({ id: "host", email: "host@example.invalid" })).toBe(true);
});
it("uses the signed-in profile and existing membership routes, without demo fallback", async () => {
  const { client, save } = entryClient(true);
  const profile = {
    preferences: { ...DEFAULT_PREFERENCES, captions: "ur" as const },
    displayName: "Riya",
    auto: true,
  };
  const data = { user: { id: "member", user_metadata: { kissa: profile } } };
  const put = vi.fn().mockResolvedValue(Response.json(data.user));
  vi.stubGlobal("fetch", put);
  const getUser = vi.fn().mockResolvedValue({ data });
  vi.mocked(supabase).mockResolvedValue({
    auth: { getUser, getSession: sessionFor("member") },
  } as unknown as Awaited<ReturnType<typeof supabase>>);
  expect(await client.getProfile()).toMatchObject(profile);
  await save(profile, "member");
  expect(getUser).toHaveBeenLastCalledWith("fixture-member");
  expect(put).toHaveBeenCalledWith("https://entry.example.invalid/auth/v1/user",
    expect.objectContaining({
      method: "PUT",
      headers: expect.objectContaining({ Authorization: "Bearer fixture-member" }),
    }),
  );
  expect(JSON.parse(put.mock.calls[0][1].body)).toEqual({ data: { kissa: profile } });
  const call = vi.mocked(routeCall);
  call.mockRejectedValueOnce(new Error("unavailable"));
  await expect(client.getMyRooms()).rejects.toThrow("unavailable");
  call.mockResolvedValueOnce({ rooms: [] });
  expect(await client.getMyRooms()).toEqual([]);
  call.mockResolvedValueOnce({ room: { id: "example" } });
  expect(await client.createRoom("Home")).toEqual({ id: "example" });
  expect(call).toHaveBeenLastCalledWith("/api/rooms", {
    method: "POST",
    body: { title: "Home" },
  });
  call.mockResolvedValueOnce({ invite: { token: "fictional" } });
  expect(await client.createInvite("example")).toEqual({ token: "fictional" });
  expect(call).toHaveBeenLastCalledWith("/api/rooms/example/invites", {
    method: "POST",
  });
  call.mockResolvedValueOnce({ roomId: "example" });
  expect(await client.joinRoom("fictional")).toEqual({ roomId: "example" });
  expect(call).toHaveBeenLastCalledWith("/api/invitations/redeem", {
    method: "POST",
    body: { token: "fictional" },
  });
});

it("keeps practice admission and cancellation consistent across storage failures", async () => {
  const token = "practice-00000000-0000-0000-0000-000000000123";
  const key = "kissa:practice:" + token;
  const guestKey = "kissa:practice:guest-rooms";
  const items = new Map([
    [key, JSON.stringify({ id: token, expiresAt: "2099-01-01" })],
    ["kissa:practice:rooms", JSON.stringify([{ id: token, role: "host" }])],
    ["kissa:practice:session", "guest"],
  ]);
  const setItem = vi.fn((k: string, v: string) => items.set(k, v));
  const storage = { getItem: (k: string) => items.get(k), setItem };
  vi.stubGlobal("sessionStorage", storage);
  vi.stubGlobal("localStorage", storage);
  vi.stubGlobal("navigator", { locks: { request: (_key: string, run: () => void) => run() } });
  const api = entryClient(false);
  await api.restore();
  for (const fail of [key, guestKey]) {
    setItem.mockImplementation((k, v) => {
      if (k === fail) throw Error("quota");
      return items.set(k, v);
    });
    await expect(api.client.joinRoom(token)).rejects.toThrow("quota");
    expect(items.has(guestKey)).toBe(false);
    expect(JSON.parse(items.get(key)!).used).toBeFalsy();
  }
  items.set("kissa:practice:session", "yes");
  await api.revokePracticeInvite(token, token);
  expect(JSON.parse(items.get(key)!)).toMatchObject({ used: true, revoked: true });
  await expect(api.client.joinRoom(token)).rejects.toMatchObject({ code: "invite_revoked" });
  vi.stubGlobal("navigator", {});
  await expect(api.revokePracticeInvite(token, token)).rejects.toMatchObject({ code: "unavailable" });
});

it("requires a separate owner decision for recordings and rechecks the cascade after Storage", async()=>{
  const place = {id:"p",title:"Home",role:"host" as const,revision:5,updatedAt:""};
  const rpc=vi.fn().mockResolvedValueOnce({data:"audio"}).mockResolvedValueOnce({data:["rooms/p/a.m4a"]}).mockResolvedValueOnce({data:"deleted"});
  const remove=vi.fn().mockResolvedValue({error:null});
  const from=vi.fn(()=>({remove}));
  vi.mocked(supabase).mockResolvedValue({auth:{getUser:async()=>({data:{user:{id:"owner"}}})},rpc,storage:{from}} as unknown as Awaited<ReturnType<typeof supabase>>);
  const api=entryClient(true);
  await expect(api.deletePlace(place,"owner")).resolves.toBe("audio");
  expect(remove).not.toHaveBeenCalled();
  await expect(api.deletePlace(place,"owner",true)).resolves.toBe("deleted");
  expect(from).toHaveBeenCalledWith("kissa-audio");
  expect(remove).toHaveBeenCalledWith(["rooms/p/a.m4a"]);
  expect(rpc.mock.calls.map(c=>c[0])).toEqual(["kissa_delete_place","kissa_prepare_place_audio","kissa_delete_place"]);
  rpc.mockResolvedValueOnce({data:["rooms/elsewhere/b.m4a"]});
  await expect(api.deletePlace(place,"owner",true)).rejects.toMatchObject({code:"denied"});
  await expect(api.deletePlace({...place,role:"guest"},"owner",true)).rejects.toMatchObject({code:"denied"});
  expect(remove).toHaveBeenCalledTimes(1);
});
