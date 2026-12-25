import { expect, it, vi } from "vitest";
import { DEFAULT_PREFERENCES } from "../contracts/rooms";
import { entryClient } from "./entryClient";
import { routeCall, supabase } from "../client/kissa";
vi.mock("../client/kissa", async (importOriginal) => {
  const original = await importOriginal<typeof import("../client/kissa")>();
  return { ...original, routeCall: vi.fn(), supabase: vi.fn() };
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
