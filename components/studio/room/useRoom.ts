import { useEffect, useRef, useState } from "react";
import { getClient } from "../../../lib/client";
import { isKissaError, KissaError } from "../../../lib/contracts/rooms";
import {
  commitRoom,
  practicePort,
  readRoom,
  type EditorRoom,
  type RoomAction,
} from "../../../lib/placement/sharedRoom";
import {
  layoutKey,
  roomStore,
  type SavedRoom,
} from "../../../lib/placement/roomStore";

export type Mode = "live" | "local" | "denied";
type Status = "loading" | "denied" | "offline" | "ready" | "failed";

const accessLost = (e: unknown) =>
  isKissaError(e, "denied") ||
  isKissaError(e, "unauthenticated") ||
  isKissaError(e, "not_found");

export function useRoom(roomId: string, mode: Mode) {
  const [room, setRoom] = useState<EditorRoom | null>(null);
  const [status, setStatus] = useState<Status>("loading");
  // Remount editor state on logout, identity change or membership loss.
  const [epoch, reset] = useState(0);
  const reload = useRef<() => void>(() => {});
  const run = useRef<
    ((current: EditorRoom, action: RoomAction) => Promise<EditorRoom>) | null
  >(null);
  useEffect(() => {
    let active = true,
      seq = 0,
      identity = 0;
    let unsubscribe: (() => void) | undefined;
    // Only the latest read matters. A superseded request may still be in
    // flight after reconnect or sign-out and must not block the new session.
    let reading: number | undefined;
    let saving: number | undefined;
    let user: string | undefined;
    const live = mode === "live" ? getClient("live") : null;
    function hide(reason: Status) {
      seq++;
      setRoom(null);
      setStatus(reason);
      if (reason === "denied" || reason === "loading") {
        identity++;
        unsubscribe?.();
        unsubscribe = undefined;
        reset((n) => n + 1);
      }
    }
    function show(next: EditorRoom) {
      setRoom(next);
      setStatus("ready");
    }
    async function refresh() {
      if (!active) return;
      if (mode === "denied" || (live && !user)) return hide("denied");
      if (live && !navigator.onLine) return hide("offline");
      const req = ++seq;
      reading = req;
      try {
        if (!live) {
          const saved = roomStore(localStorage, layoutKey(roomId)).getScene();
          show({ ...saved, canEdit: true });
          return;
        }
        const data = await live.getScene(roomId);
        if (!active || req !== seq) return;
        show(readRoom(roomId, data));
        if (!unsubscribe) {
          const owner = identity;
          unsubscribe = live.subscribeToRoom(roomId, (event) => {
            if (
              owner === identity &&
              event.roomId === roomId &&
              event.kind !== "memories"
            )
              void refresh();
          });
          // Close the gap between the initial read and subscription.
          void refresh();
        }
      } catch (error) {
        if (active && req === seq)
          hide(
            accessLost(error)
              ? "denied"
              : isKissaError(error, "network")
                ? "offline"
                : "failed",
          );
      } finally {
        if (reading === req) reading = undefined;
      }
    }
    reload.current = () => void refresh();
    run.current = async (current, action) => {
      if (mode === "denied" || (live && !user))
        throw new KissaError("denied", "No access.");
      const owner = identity;
      const req = ++seq;
      saving = owner;
      try {
        const client =
          live ?? practicePort(roomId, localStorage, navigator.locks);
        const next = await commitRoom(client, roomId, current, action, !live);
        if (!active || identity !== owner) throw new KissaError("denied","Session changed.");
        // A subscription may have raced our read. Fetch again instead of
        // overwriting a newer revision with the result of this operation.
        if (seq === req) show(next);
        else await refresh();
        if (!active || identity !== owner) throw new KissaError("denied","Session changed.");
        return next;
      } catch (error) {
        if (active && owner === identity) {
          if (accessLost(error)) hide("denied");
          else await refresh();
        }
        throw error;
      } finally {
        if (saving === owner) saving = undefined;
      }
    };
    const stop = live?.onSessionChange((session) => {
      if (!active) return;
      if (user !== session?.id) {
        hide("loading");
        user = session?.id;
      }
      void refresh();
    });
    function storage(e: StorageEvent) {
      if (e.key === null || e.key === layoutKey(roomId)) void refresh();
    }
    const offline = () => hide("offline");
    // Repair a missed event after reconnect, including deployments without
    // Realtime. Never restore a logged-out session or overwrite an active save.
    let poll: ReturnType<typeof setInterval> | undefined;
    if (!live) void refresh();
    if (mode === "local") window.addEventListener("storage", storage);
    if (live) {
      if (process.env.NEXT_PUBLIC_KISSA_SHARED_LAYOUTS === "1") {
        poll = setInterval(() => {
          if (
            active && user && unsubscribe && navigator.onLine &&
            !document.hidden && reading !== seq && saving !== identity
          ) void refresh();
        }, process.env.NEXT_PUBLIC_KISSA_REALTIME === "1" ? 30000 : 3500);
      }
      window.addEventListener("offline", offline);
      window.addEventListener("online", refresh);
      window.addEventListener("focus", refresh);
    }
    return () => {
      active = false;
      clearInterval(poll);
      run.current = null;
      stop?.();
      unsubscribe?.();
      window.removeEventListener("storage", storage);
      window.removeEventListener("offline", offline);
      window.removeEventListener("online", refresh);
      window.removeEventListener("focus", refresh);
    };
  }, [roomId, mode]);
  return {
    room,
    status,
    epoch,
    setLocal: (saved: SavedRoom) => {
      if (mode === "local") setRoom({ ...saved, canEdit: true });
    },
    reload: () => reload.current(),
    async commit(action: RoomAction) {
      if (!run.current || !room || status !== "ready")
        throw new KissaError("unavailable", "Room not ready.");
      return run.current(room, action);
    },
  };
}
