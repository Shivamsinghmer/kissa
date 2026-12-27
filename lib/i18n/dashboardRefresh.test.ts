import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { RoomSummary } from "../contracts/rooms";
import { watchDashboard } from "./dashboardRefresh";

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("window", new EventTarget());
  vi.stubGlobal("document", Object.assign(new EventTarget(), { hidden: false }));
  vi.stubGlobal("navigator", { onLine: true });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it("polls a visible live dashboard and checks immediately after Android resumes", async () => {
  const read = vi.fn(async () => []);
  const stop = watchDashboard(true, read, vi.fn(), vi.fn());
  await vi.advanceTimersByTimeAsync(10_010);
  expect(read).toHaveBeenCalledTimes(2);
  Object.assign(document, { hidden: true });
  document.dispatchEvent(new Event("visibilitychange"));
  await vi.advanceTimersByTimeAsync(60_000);
  expect(read).toHaveBeenCalledTimes(2);
  Object.assign(document, { hidden: false });
  document.dispatchEvent(new Event("visibilitychange"));
  window.dispatchEvent(new Event("focus"));
  await vi.advanceTimersByTimeAsync(1);
  expect(read).toHaveBeenCalledTimes(3);
  stop();
  window.dispatchEvent(new Event("pageshow"));
  await vi.advanceTimersByTimeAsync(30_000);
  expect(read).toHaveBeenCalledTimes(3);
});

it("ignores a late membership response after disconnect and recovery", async () => {
  let release!: (rooms: RoomSummary[]) => void;
  const first = new Promise<RoomSummary[]>((resolve) => { release = resolve; });
  const read = vi.fn(async (): Promise<RoomSummary[]> => []).mockImplementationOnce(() => first);
  const update = vi.fn(), failed = vi.fn();
  const stop = watchDashboard(true, read, update, failed);
  await vi.advanceTimersByTimeAsync(1);
  Object.assign(navigator, { onLine: false });
  window.dispatchEvent(new Event("offline"));
  expect(failed).toHaveBeenCalledOnce();
  Object.assign(navigator, { onLine: true });
  window.dispatchEvent(new Event("online"));
  await vi.advanceTimersByTimeAsync(1);
  expect(update).toHaveBeenCalledWith([]);
  release([]);
  await first;
  expect(update).toHaveBeenCalledOnce();
  stop();
});

it("expires a stalled read, retries and ignores the old result after sign-out", async () => {
  let release!: (rooms: RoomSummary[]) => void;
  const read = vi.fn(() => new Promise<RoomSummary[]>((resolve) => { release = resolve; }));
  const update = vi.fn(), failed = vi.fn();
  const stop = watchDashboard(true, read, update, failed);
  await vi.advanceTimersByTimeAsync(10_001);
  expect(failed).toHaveBeenCalledOnce();
  release([]);
  await vi.advanceTimersByTimeAsync(10_001);
  expect(read).toHaveBeenCalledTimes(2);
  stop();
  release([]);
  await vi.advanceTimersByTimeAsync(20_000);
  expect(update).not.toHaveBeenCalled();
  expect(failed).toHaveBeenCalledOnce();
});
