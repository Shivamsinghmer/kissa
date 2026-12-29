"use client";
import { useEffect, useRef, useState } from "react";
import { isKissaError, type Invite, type KissaClient } from "../../lib/contracts/rooms";
import { useApp } from "../i18n/AppProviders";
import s from "../ui/entry.module.css";
import { FamilyPath } from "../ui/FamilyPath";
export function InviteDialog({
  roomId,
  roomTitle,
  showSuffix,
  client,
  onClose,
}: {
  roomId: string;
  roomTitle?: string;
  showSuffix?: boolean;
  client: KissaClient;
  onClose: () => void;
}) {
  const { api, t, lang, dir } = useApp();
  const dialog = useRef<HTMLDialogElement>(null),
    field = useRef<HTMLInputElement>(null),
    createButton = useRef<HTMLButtonElement>(null);
  const [link, set] = useState<Invite>(),
    [status, say] = useState(""),
    [busy, wait] = useState(false);
  useEffect(() => {
    const el = dialog.current!;
    const trigger = document.activeElement;
    el.showModal();
    return () => {
      el.close();
      if (trigger instanceof HTMLElement) trigger.focus();
    };
  }, []);
  // The focused action is removed when the link is created or revoked.
  // Leave focus alone if the user has already moved to Close.
  useEffect(() => {
    if (busy || !dialog.current?.open || dialog.current.contains(document.activeElement)) return;
    (link ? field.current : createButton.current)?.focus();
  }, [busy, link]);
  async function generate() {
    if (busy) return;
    wait(true);
    say("");
    try {
      set(await client.createInvite(roomId));
    } catch (e) {
      say(isKissaError(e, "denied") ? t.denied : t.failed);
    } finally {
      wait(false);
    }
  }
  async function revoke() {
    if (!link || busy) return;
    wait(true);
    try {
      await api.revokePracticeInvite(roomId, link.token);
      set(undefined);
      say(t.revoked);
    } catch (e) {
      say(isKissaError(e, "invite_used") ? t.used : t.failed);
    } finally {
      wait(false);
    }
  }
  async function share() {
    if (!link || busy) return;
    try {
      await navigator.share({ title: "Kissa", url: link.url });
    } catch (e) {
      if (!(e instanceof Error && e.name === "AbortError")) say(t.manual);
    }
  }
  async function copy() {
    if (!link || busy) return;
    wait(true);
    try {
      await navigator.clipboard.writeText(link.url);
      say(t.copied);
    } catch {
      field.current?.select();
      say(t.manual);
    } finally {
      wait(false);
    }
  }
  return (
    <dialog
      ref={dialog}
      dir={dir}
      lang={lang}
      aria-labelledby="invite-title"
      aria-describedby={roomTitle ? "invite-place" : undefined}
      className={s.dialog}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialog.current) onClose();
      }}
    >
      <div className={s.panel}>
        <h2 id="invite-title">{t.share}</h2>
        {roomTitle && (
          <p id="invite-place" className={s.invitePlace}>
            <bdi>{roomTitle}</bdi>
            {showSuffix && <> · <bdi dir="ltr">{roomId.slice(-6)}</bdi></>}
          </p>
        )}
        <p>{t.oneUse}</p>
        {!link && (lang==="en" || lang==="hi") ? <FamilyPath stage="invite"/> : client.mode==="fixture" && <p>{t.sameBrowser}</p>}
        {link ? (
          <>
            {(lang==="en"||lang==="hi") && <p>{lang==="hi"?"लिंक कॉपी करके परिवार के किसी एक सदस्य को निजी संदेश में भेजें।":"Copy this link and paste it into a private message to one family member."}</p>}
            <input
              aria-label={t.share}
              ref={field}
              dir="ltr"
              readOnly
              value={link.url}
              onFocus={(e) => e.target.select()}
            />
            <small>
              {t.expires} · {new Date(link.expiresAt).toLocaleString(lang)}
            </small>
            {typeof navigator.share === "function" && (
              <button className={s.primary} onClick={share} disabled={busy}>{t.share}</button>
            )}
            <button className={s.primary} onClick={copy} disabled={busy}>
              {t.copy}
            </button>
            {client.mode === "fixture" && !!navigator.locks && (
              <button disabled={busy} onClick={revoke}>{t.revoke}</button>
            )}
          </>
        ) : (
          <button ref={createButton} disabled={busy} className={s.primary} onClick={generate}>
            {t.makeLink}
          </button>
        )}
        {status && <p role="status">{status}</p>}
        <button onClick={onClose}>{t.close}</button>
      </div>
    </dialog>
  );
}
