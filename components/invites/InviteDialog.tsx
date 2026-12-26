"use client";
import { useEffect, useRef, useState } from "react";
import { isKissaError, type Invite, type KissaClient } from "../../lib/contracts/rooms";
import { useApp } from "../i18n/AppProviders";
import s from "../ui/entry.module.css";
export function InviteDialog({
  roomId,
  client,
  onClose,
}: {
  roomId: string;
  client: KissaClient;
  onClose: () => void;
}) {
  const { api, t, lang, dir } = useApp();
  const dialog = useRef<HTMLDialogElement>(null),
    field = useRef<HTMLInputElement>(null);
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
        <p>{t.oneUse}</p>
        {client.mode === "fixture" && <p>{t.sameBrowser}</p>}
        {link ? (
          <>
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
            <button className={s.primary} onClick={copy} disabled={busy}>
              {t.copy}
            </button>
            {client.mode === "fixture" && !!navigator.locks && (
              <button disabled={busy} onClick={revoke}>{t.revoke}</button>
            )}
          </>
        ) : (
          <button disabled={busy} className={s.primary} onClick={generate}>
            {t.makeLink}
          </button>
        )}
        {status && <p role="status">{status}</p>}
        <button onClick={onClose}>{t.close}</button>
      </div>
    </dialog>
  );
}
