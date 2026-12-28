"use client";
import { useEffect, useRef, useState } from "react";
import type { Language } from "../../lib/languages";
import type { FamilyTarget } from "../../lib/placement/family";
import s from "./MemoryPanel.module.css";

export function FamilyMedia({
  target,
  hi,
}: {
  target: FamilyTarget;
  hi: boolean;
}) {
  const video =
    target.asset === "television" ||
    /^(tv|television|टीवी)$/i.test(target.title);
  const [file, select] = useState<File>();
  const [url, show] = useState("");
  useEffect(() => {
    if (!file) return;
    const src = URL.createObjectURL(file);
    show(src);
    return () => URL.revokeObjectURL(src);
  }, [file]);
  if (
    !video &&
    target.asset !== "album" &&
    !/photo|तस्वीर|फ़ोटो/i.test(target.title)
  )
    return null;
  return (
    <details className={s.keepsake}>
      <summary>
        {video
          ? hi
            ? "परिवार का वीडियो देखें"
            : "Play a family video"
          : hi
            ? "तस्वीर देखें"
            : "Look through a photo"}
      </summary>
      <small>
        {hi
          ? "सिर्फ़ यहाँ देखें। केवल लिखी कहानी सहेजी जाएगी।"
          : "Preview on this device while you write. The file stays off the shared story."}
      </small>
      <input
        type="file"
        accept={
          video ? "video/mp4,video/webm" : "image/jpeg,image/png,image/webp"
        }
        onChange={(e) => {
          show("");
          select(e.target.files?.[0]);
        }}
      />
      {url &&
        (video ? (
          <video controls playsInline src={url} />
        ) : (
          <img
            src={url}
            alt={hi ? "चुनी हुई तस्वीर" : "Selected family photo"}
          />
        ))}
    </details>
  );
}

export function GeneratedVoice({
  text,
  language,
  hi,
}: {
  text: string;
  language?: Language;
  hi: boolean;
}) {
  const [phase, set] = useState("idle");
  const [src, show] = useState("");
  const job = useRef<AbortController | null>(null);
  useEffect(
    () => () => {
      job.current?.abort();
      if (src) URL.revokeObjectURL(src);
    },
    [src],
  );
  if (!["hi", "en"].includes(language ?? "") || text.length > 500) return null;
  async function request() {
    const controller = new AbortController();
    job.current = controller;
    set("busy");
    try {
      const r = await fetch("/api/voice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, language }),
        signal: controller.signal,
      });
      if (!r.ok) throw Error();
      const data = await r.blob();
      if (!controller.signal.aborted) show(URL.createObjectURL(data));
    } catch {
      set("error");
    }
  }
  return (
    <details className={s.keepsake}>
      <summary>
        {hi ? "बुलबुल · कृत्रिम आवाज़" : "Bulbul · generated voice"}
      </summary>
      {src ? (
        <audio controls src={src} />
      ) : (
        <>
          <small>
            {hi
              ? "अनुमति होने पर ही शब्द Sarvam को भेजें।"
              : "Only send this text if you have permission. This uses a preset AI voice."}
          </small>
          <button type="button" disabled={phase === "busy"} onClick={request}>
            {hi ? "Sarvam को भेजें" : "Send text to Sarvam"}
          </button>
          {phase === "error" && (
            <small role="alert">
              {hi ? "आवाज़ उपलब्ध नहीं है।" : "Voice unavailable. Try again."}
            </small>
          )}
        </>
      )}
    </details>
  );
}

export function Transcript({
  blob,
  hi,
  apply,
}: {
  blob: Blob;
  hi: boolean;
  apply: (text: string, lang?: Language) => void;
}) {
  const [result, show] = useState<{ text: string; language?: Language }>();
  const [phase, set] = useState("idle");
  const job = useRef<AbortController | null>(null);
  useEffect(() => () => job.current?.abort(), []);
  async function send() {
    const ctrl = new AbortController();
    job.current = ctrl;
    set("busy");
    try {
      const data = new FormData();
      data.set(
        "file",
        blob,
        "take." +
          (blob.type.includes("mp4")
            ? "mp4"
            : blob.type.includes("ogg")
              ? "ogg"
              : "webm"),
      );
      const res = await fetch("/api/memory", {
        method: "POST",
        body: data,
        signal: ctrl.signal,
      });
      if (!res.ok) throw Error();
      const answer = await res.json();
      if (answer.engine !== "saaras" || !answer.text?.trim()) throw Error();
      show(answer);
    } catch {
      set("error");
    }
  }
  return (
    <details className={s.keepsake}>
      <summary>
        {hi ? "Saaras से लिप्यंतरण" : "Transcribe this take with Saaras"}
      </summary>
      {result ? (
        <>
          <p dir="auto">{result.text}</p>
          <button
            type="button"
            disabled={result.text.length > 2000}
            onClick={() => apply(result.text, result.language)}
          >
            {hi ? "मसौदे को बदलें" : "Replace draft with transcript"}
          </button>
        </>
      ) : (
        <>
          <small>
            {hi
              ? "केवल अनुमति मिलने पर भेजें। परिवार से साझा करने की अनुमति अलग है।"
              : "Only with the speaker’s permission. Family sharing is a separate choice."}
          </small>
          <button type="button" disabled={phase === "busy"} onClick={send}>
            {hi ? "रिकॉर्डिंग Sarvam को भेजें" : "Send recording to Sarvam"}
          </button>
          {phase === "error" && (
            <small role="alert">
              {hi ? "फिर कोशिश करें।" : "Try a shorter clip or type the words."}
            </small>
          )}
        </>
      )}
    </details>
  );
}
