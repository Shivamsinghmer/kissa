import { expect, it, vi } from "vitest";
import { DEFAULT_PREFERENCES } from "../contracts/rooms";
import { entryClient } from "./entryClient";
import { routeCall, supabase } from "../client/kissa";
import * as clients from "../client";
import type { SessionUser } from "../contracts/rooms";
vi.mock("../client/kissa", async (importOriginal) => {
  const original = await importOriginal<typeof import("../client/kissa")>();
  return { ...original, routeCall: vi.fn(), supabase: vi.fn() };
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
      updateUser: async ({ data }: { data: unknown }) => {
        user.user_metadata = data;
        return { data: { user } };
      },
      getUser: async () => ({ data: { user } }),
    },
  } as unknown as Awaited<ReturnType<typeof supabase>>);
  const phone = entryClient(true);
  expect(await phone.client.getProfile()).toBeNull();
  await phone.save(choices);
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
  const updateUser = vi.fn().mockResolvedValue({ data });
  vi.mocked(supabase).mockResolvedValue({
    auth: { getUser: async () => ({ data }), updateUser },
  } as unknown as Awaited<ReturnType<typeof supabase>>);
  expect(await client.getProfile()).toMatchObject(profile);
  await save(profile);
  expect(updateUser).toHaveBeenCalledWith({ data: { kissa: profile } });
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
