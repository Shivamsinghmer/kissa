"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, UserPlus } from "lucide-react";
import { entryPhrase } from "../ui/entryPhrase";
import { Wordmark } from "../ui/Wordmark";
import styles from "../studio/room/room.module.css";
import { createPortal } from "react-dom";
import { useApp } from "../i18n/AppProviders";
import { InviteDialog } from "./InviteDialog";
import type { RoomSummary } from "../../lib/contracts/rooms";
import RoomEditor from "../studio/room/RoomEditor";
function useMembership(id: string) {
  const { api, user } = useApp();
  const [value, set] = useState<RoomSummary | null>();
  useEffect(() => {
    let active = true;
    set(undefined);
    if (user)
      api.client
        .getMyRooms()
        .then((list) => {
          if (active) set(list.find((r) => r.id === id) ?? null);
        })
        .catch(() => {
          if (active) set(null);
        });
    return () => {
      active = false;
    };
  }, [user, api, id]);
  return user === null ? null : value;
}
export function RoomNavigation({ roomId, familySlot }: { roomId: string; familySlot?: HTMLElement | null }) {
  const { api, t, lang } = useApp(),
    router = useRouter();
  const room = useMembership(roomId);
  const [open, set] = useState(false);
  return (
    <>
      {room && (
        <bdi className={styles.name} title={room.title}>
          {room.title}
        </bdi>
      )}
      <button onClick={() => router.push("/dashboard")}>
        <ArrowLeft size={16} />
        {t.places}
      </button>
      {room?.role === "host" && (
        <>
          {familySlot && createPortal(
            <button className={styles.shareFamily} onClick={() => set(true)} aria-haspopup="dialog">
              <UserPlus size={22} />
              {entryPhrase(lang, "Share a private link", "निजी लिंक भेजें")}
            </button>,familySlot)}
          <button className={styles.invite} aria-haspopup="dialog" onClick={() => set(true)}>
            <UserPlus size={16} />
            {t.invite}
          </button>
          {open &&
            createPortal(
              <InviteDialog
                roomId={roomId}
                roomTitle={room.title}
                client={api.client}
                onClose={() => set(false)}
              />,
              document.body,
            )}
        </>
      )}
    </>
  );
}
export function PracticeRoom({ roomId }: { roomId: string }) {
  const { t } = useApp();
  const room = useMembership(roomId);
  if (!room)
    return (
      <main className={styles.waiting}>
        <Wordmark />
        <p role="status">{room === undefined ? t.loading : t.denied}</p>
        {room === null && <a href="/login">{t.login}</a>}
      </main>
    );
  return <RoomEditor key={roomId} roomId={roomId} mode="local" />;
}
