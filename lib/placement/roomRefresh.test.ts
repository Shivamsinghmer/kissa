import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { SessionUser } from "../contracts/rooms";
import { KissaError } from "../contracts/rooms";
import { useRoom } from "../../components/studio/room/useRoom";

// Run the real room effect with a controlled clock and observable state writes.
// No network requests, browser sessions, or actual React DOM are needed.
const fixture = vi.hoisted(() => ({
  cleanup: () => {},
  room: vi.fn(),
  status: vi.fn(),
  getScene: vi.fn(),
  session: (_user: SessionUser | null) => {},
  unsubscribe: vi.fn(),
}));
vi.mock("react", () => ({
  useEffect: (setup: () => () => void) => {
    fixture.cleanup = setup();
  },
  useState: (value: unknown) => [
    value,
    value === null
      ? fixture.room
      : value === "loading"
        ? fixture.status
        : vi.fn(),
  ],
  useRef: (current: unknown) => ({ current }),
}));
vi.mock("../client", () => ({
  getClient: () => ({
    onSessionChange: (observe: typeof fixture.session) => {
      fixture.session = observe;
      return () => {};
    },
    getScene: fixture.getScene,
    subscribeToRoom: () => fixture.unsubscribe,
  }),
}));

const account = { id: "host", email: null };
const scene = (revision: number) => ({
  roomId: "courtyard",
  revision,
  layoutVersion: 1,
  objects: [],
  canEdit: true,
  canUndo: false,
});
beforeEach(() => {
  vi.useFakeTimers();
  vi.stubEnv("NEXT_PUBLIC_KISSA_SHARED_LAYOUTS", "1");
  vi.stubEnv("NEXT_PUBLIC_KISSA_REALTIME", "0");
  vi.stubGlobal("window", new EventTarget());
  vi.stubGlobal("document", { hidden: false });
  vi.stubGlobal("navigator", { onLine: true });
  fixture.getScene.mockReset().mockResolvedValue(scene(0));
});
afterEach(() => {
  fixture.cleanup();
  vi.clearAllMocks();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

it("finishes a four-second fallback read even when the poll period is 3.5 seconds", async () => {
  fixture.getScene.mockImplementation(
    () => new Promise((resolve) => setTimeout(() => resolve(scene(1)), 4000)),
  );
  useRoom("courtyard", "live");
  fixture.session(account);
  fixture.room.mockClear(); // Session change clears the previous user's room.
  await vi.advanceTimersByTimeAsync(8000);
  expect(fixture.getScene).toHaveBeenCalledTimes(2);
  expect(fixture.room).toHaveBeenCalledTimes(2);
  await vi.advanceTimersByTimeAsync(6500);
  expect(fixture.getScene).toHaveBeenCalledTimes(3);
  expect(fixture.room).toHaveBeenCalledTimes(3);
});

it("reconnect supersedes a hung read and discards the stale reply", async () => {
  useRoom("courtyard", "live");
  fixture.session(account);
  await vi.advanceTimersByTimeAsync(0);
  let late!: (value: ReturnType<typeof scene>) => void;
  fixture.getScene.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        late = resolve;
      }),
  );
  await vi.advanceTimersByTimeAsync(3500);
  window.dispatchEvent(new Event("offline"));
  expect(fixture.room).toHaveBeenLastCalledWith(null);
  fixture.getScene.mockResolvedValue(scene(5));
  window.dispatchEvent(new Event("online"));
  await vi.advanceTimersByTimeAsync(0);
  late(scene(2));
  await vi.advanceTimersByTimeAsync(3500);
  expect(fixture.getScene).toHaveBeenCalledTimes(5);
  expect(fixture.room).toHaveBeenLastCalledWith(
    expect.objectContaining({ revision: 5 }),
  );
  expect(fixture.room).not.toHaveBeenCalledWith(
    expect.objectContaining({ revision: 2 }),
  );
});

it("clears private state after denied membership and stops polling", async () => {
  useRoom("courtyard", "live");
  fixture.session(account);
  await vi.advanceTimersByTimeAsync(0);
  fixture.getScene.mockRejectedValueOnce(
    new KissaError("denied", "Access ended"),
  );
  await vi.advanceTimersByTimeAsync(10500);
  expect(fixture.getScene).toHaveBeenCalledTimes(3);
  expect(fixture.status).toHaveBeenLastCalledWith("denied");
  expect(fixture.room).toHaveBeenLastCalledWith(null);
  expect(fixture.unsubscribe).toHaveBeenCalledOnce();
});
