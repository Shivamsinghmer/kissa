import { useEffect, useState } from "react";
import { getClient } from "../../../lib/client";
import { isKissaError } from "../../../lib/contracts/rooms";
import { readLegacy } from "../../../lib/placement/room";
import {
  layoutKey,
  roomStore,
  type SavedRoom,
} from "../../../lib/placement/roomStore";

export type Mode = "live" | "local" | "denied";
export function useRoom(roomId: string, mode: Mode) {
  const [room, setRoom] = useState<SavedRoom | null>(null);
  const [status, setStatus] = useState<
    "loading" | "denied" | "offline" | "ready" | "failed"
  >("loading");
  const [attempt, retry] = useState(0);
  useEffect(() => {
    let active = true,
      seq = 0;
    let unsubscribe: (() => void) | undefined;
    function hide(reason: typeof status) {
      seq++;
      setRoom(null);
      setStatus(reason);
    }
    if (mode === "denied") {
      hide("denied");
      return;
    }
    if (mode === "local") {
      function read() {
        try {
          setRoom(roomStore(localStorage, layoutKey(roomId)).getScene());
          setStatus("ready");
        } catch {
          hide("failed");
        }
      }
      function storage(e: StorageEvent) {
        if (e.key === null || e.key === layoutKey(roomId)) read();
      }
      read();
      window.addEventListener("storage", storage);
      return () => window.removeEventListener("storage", storage);
    }
    const client = getClient("live");
    let user: string | undefined;
    async function refresh() {
      if (!active || !user) return;
      if (!navigator.onLine) {
        hide("offline");
        return;
      }
      const req = ++seq;
      try {
        const data = await client.getScene(roomId);
        if (!active || seq !== req) return;
        if (data.roomId !== roomId) {
          hide("denied");
          return;
        }
        const objects = readLegacy(data);
        setRoom({ revision: data.revision, objects, canUndo: false });
        setStatus("ready");
        if (!unsubscribe) {
          unsubscribe = client.subscribeToRoom(roomId, (event) => {
            if (event.roomId === roomId && event.kind === "scene")
              void refresh();
          });
          // Close the gap between the initial read and subscription.
          void refresh();
        }
      } catch (error) {
        if (active && seq === req)
          hide(
            isKissaError(error, "network")
              ? "offline"
              : isKissaError(error)
                ? "denied"
                : "failed",
          );
      }
    }
    const stop = client.onSessionChange((session) => {
      if (!active) return;
      if (user !== session?.id) {
        unsubscribe?.();
        unsubscribe = undefined;
        hide("loading");
        user = session?.id;
      }
      if (!user) hide("denied");
      else void refresh();
    });
    const offline = () => hide("offline");
    window.addEventListener("offline", offline);
    window.addEventListener("online", refresh);
    window.addEventListener("focus", refresh);
    return () => {
      active = false;
      stop();
      unsubscribe?.();
      window.removeEventListener("offline", offline);
      window.removeEventListener("online", refresh);
      window.removeEventListener("focus", refresh);
    };
  }, [roomId, mode, attempt]);
  return {
    room,
    status,
    setRoom,
    reload: () => {
      setStatus("loading");
      retry((i) => i + 1);
    },
  };
}
