/**
 * Realtime room events, behind NEXT_PUBLIC_KISSA_REALTIME=1.
 *
 * The channel listens to inserts on public.room_events for one room. That
 * table is the only one published to Realtime (see the 1400 migration), and
 * its RLS policy already limits reads to active members, so a non-member
 * subscribing receives nothing. A revision gap still has to be repaired by
 * fetching a fresh snapshot, which the caller does on reconnect.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import type { RoomEvent, Unsubscribe } from "../contracts/rooms";

export function realtimeEnabled() {
  return process.env.NEXT_PUBLIC_KISSA_REALTIME === "1";
}

export function eventKind(rowKind: string | null | undefined): RoomEvent["kind"] {
  if (rowKind === "accept" || rowKind === "undo") return "scene";
  return "proposal";
}

export function subscribeToRoomEvents(
  client: SupabaseClient,
  roomId: string,
  onEvent: (event: RoomEvent) => void,
): Unsubscribe {
  if (!realtimeEnabled()) return () => {};
  const channel = client
    .channel(`room:${roomId}`)
    .on(
      "postgres_changes",
      {
        event: "INSERT",
        schema: "public",
        table: "room_events",
        filter: `room_id=eq.${roomId}`,
      },
      (payload) => {
        const row = payload.new as { revision?: number; kind?: string };
        onEvent({
          kind: eventKind(row.kind),
          roomId,
          revision: Number(row.revision ?? 0),
        });
      },
    )
    .subscribe();
  return () => {
    void client.removeChannel(channel);
  };
}
