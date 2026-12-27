import type { RoomSummary } from "../contracts/rooms";

const pollMs = 10_000;
const timeoutMs = 10_000;

// A removed member may no longer receive room events. Recheck the authorized
// list independently, including when Android restores a suspended tab.
export function watchDashboard(
  live: boolean,
  read: () => Promise<RoomSummary[]>,
  update: (rooms: RoomSummary[]) => void,
  failed: (error: unknown) => void,
) {
  let version = 0;
  let timer: ReturnType<typeof setTimeout>;
  function invalidate() {
    clearTimeout(timer);
    version++;
  }
  function finish(request: number, apply: () => void) {
    if (request !== version) return;
    invalidate();
    apply();
    if (live) timer = setTimeout(refresh, pollMs);
  }
  async function load() {
    const request = version;
    timer = setTimeout(() => {
      finish(request, () => failed(new Error("Dashboard request timed out")));
    }, timeoutMs);
    try {
      const rooms = await read();
      finish(request, () => update(rooms));
    } catch (error) {
      finish(request, () => failed(error));
    }
  }
  function refresh() {
    invalidate();
    if (document.hidden) return;
    if (live && !navigator.onLine) {
      failed(new Error("Offline"));
      return;
    }
    // Coalesce pageshow, visibility and focus events in the same task.
    timer = setTimeout(load, 0);
  }
  function changed(event: StorageEvent) {
    if (!live && (event.key === null || event.key === "kissa:practice:rooms"))
      refresh();
  }
  const events = ["focus", "pageshow", "online", "offline"];
  events.forEach((event) => window.addEventListener(event, refresh));
  document.addEventListener("visibilitychange", refresh);
  window.addEventListener("storage", changed);
  refresh();
  return () => {
    invalidate();
    events.forEach((event) => window.removeEventListener(event, refresh));
    document.removeEventListener("visibilitychange", refresh);
    window.removeEventListener("storage", changed);
  };
}
