"use client";
import { useApp } from "../../i18n/AppProviders";
import { roomText } from "../roomText";
import { Voice } from "../walk/Voice";
import { accessToken } from "../../../lib/client/kissa";
import { parseTurn, type Turn } from "../../../lib/placement/guideTurn";
import { useEffect, useRef, useState, useId } from "react";
import "../../ui/welcomeMotion.css";
import s from "./room.module.css";
import m from "./mithu.module.css";

export function Mithu({
  size = 80,
  mood = "idle",
}: {
  size?: number;
  mood?: "idle" | "listening" | "talking" | "happy";
}) {
  const id = useId().replace(/:/g, "");
  const paint = (part: string) => "url(#" + id + part + ")";
  return (
    <svg
      className={m.bird}
      data-mood={mood}
      width={size}
      height={size}
      viewBox="0 0 128 128"
      aria-hidden="true"
    >
      <defs>
        {[
          ["sky", "#fff5cd", "#ffdc90", "#eaa34e"],
          ["crown", "#e1ef81", "#87c547", "#30774c"],
          ["body", "#c9e971", "#74b349", "#1d6049"],
          ["wing", "#a0cd47", "#348553", "#114a46"],
          ["beak", "#ffac65", "#ec482e", "#8c2020"],
          ["eye", "#5f4a2f", "#251a15", "#0f1311"],
        ].map(([part, light, mid, dark]) => (
          <radialGradient id={id + part} key={part} cx="37%" cy="23%" r="78%">
            <stop stopColor={light} />
            <stop offset=".58" stopColor={mid} />
            <stop offset="1" stopColor={dark} />
          </radialGradient>
        ))}
      </defs>
      <circle cx="63" cy="64" r="58" fill={paint("sky")} />
      <path d="M8 102Q56 117 120 99L119 107Q59 127 8 109" fill="#764127" />
      <path
        d="M11 104Q65 117 113 102"
        stroke="#d5985f"
        strokeWidth="2"
        fill="none"
      />
      <g className={m.breath}>
        <path
          d="M48 79Q34 98 5 116L39 106 15 125Q54 111 60 94"
          fill="#105448"
        />
        <path d="M47 87Q28 111 10 115Q48 106 52 89" fill="#328890" />
        <path
          d="M40 51C32 68 29 92 48 104Q77 118 93 95Q102 79 86 54Z"
          fill={paint("body")}
        />
        <path
          d="M72 78Q83 86 93 78M69 84Q80 93 89 87M63 91Q74 99 81 94"
          fill="none"
          stroke="#d5e97d"
          strokeWidth="2"
          opacity=".52"
          strokeLinecap="round"
        />
        <g className={m.wing}>
          <path
            d="M57 58Q27 48 23 89L17 104Q58 96 65 73Q68 63 57 58"
            fill={paint("wing")}
          />
          <path
            d="M53 76Q40 94 20 102M62 72Q43 86 29 90M51 66Q42 76 31 79"
            stroke="#8ec852"
            strokeWidth="2.4"
            opacity=".75"
            strokeLinecap="round"
            fill="none"
          />
          <path d="M39 60Q51 50 59 64Q42 70 30 81Q30 67 39 60" fill="#84bb4b" />
        </g>
        <path d="M37 53Q52 73 88 55L90 66Q53 87 36 59" fill="#232e22" />
        <path d="M35 57Q54 79 90 62L91 69Q60 87 34 63" fill="#e47159" />
        <g className={m.head}>
          <path
            d="M34 54C21 31 39 10 62 9Q94 7 98 37Q101 58 80 64Q50 73 34 54"
            fill={paint("crown")}
          />
          <path
            d="M43 28Q47 15 68 14M42 21Q49 12 57 11"
            stroke="#edf396"
            strokeWidth="2.6"
            strokeLinecap="round"
            opacity=".68"
            fill="none"
          />
          <path d="M58 48Q73 50 91 37Q93 56 78 60Q62 62 58 48" fill="#c1dc68" />
          <path
            d="M59 46Q65 53 72 52M55 49Q67 61 77 57"
            stroke="#edf699"
            strokeWidth="2"
            strokeLinecap="round"
            opacity=".72"
            fill="none"
          />
          <path d="M76 54L93 44Q87 62 66 66Z" fill="#253728" />
          <g className={m.eye}>
            <circle cx="74" cy="35" r="12" fill="#657532" />
            <circle cx="74" cy="35" r="11" fill="#fff7ce" />
            <circle cx="74" cy="35" r="9.4" fill="#e8b355" />
            <g className={m.gaze}>
              <circle cx="75" cy="35" r="8" fill={paint("eye")} />
              <circle cx="72" cy="32" r="2.8" fill="white" />
              <circle cx="78" cy="38" r="1.2" fill="white" />
            </g>
          </g>
          <path
            className={m.jaw}
            d="M87 45Q88 63 103 50L107 43Z"
            fill="#792627"
          />
          <path
            d="M88 39C90 28 105 32 109 41Q113 50 104 57Q103 46 89 46Z"
            fill={paint("beak")}
          />
          <path
            d="M96 35Q105 36 107 43"
            fill="none"
            stroke="#ffbc8b"
            strokeWidth="2.3"
            strokeLinecap="round"
          />
          <ellipse cx="94" cy="39" rx="2.3" ry="1.6" fill="#9c2c1a" />
          <path
            d="M32 41C27 12 62 -2 83 14"
            strokeWidth="6"
            stroke="#183832"
            fill="none"
          />
          <rect x="22" y="29" rx="10" width="22" height="30" fill="#153c31" />
          <rect x="25" y="32" rx="8" width="16" height="23" fill="#375f4b" />
          <path
            d="M30 40V47M34 37V50M38 41V46"
            stroke="#ffd790"
            strokeLinecap="round"
            strokeWidth="2"
          />
          <path
            d="M36 55Q44 77 72 66"
            fill="none"
            strokeWidth="3"
            stroke="#183832"
          />
          <rect x="65" y="61" width="16" height="9" rx="4.5" fill="#183832" />
        </g>
      </g>
      {[47, 53, 73, 79].map((x) => (
        <path
          key={x}
          d={"M" + x + " 110q2-9 7-4"}
          fill="none"
          stroke="#df9d69"
          strokeWidth="4.8"
          strokeLinecap="round"
        />
      ))}
    </svg>
  );
}

export function useGuide(roomId: string, local: boolean) {
  const { lang } = useApp();
  const t = (en: string, hi: string) => roomText(lang, en, hi);
  const [consent, allow] = useState(false);
  const [busy, wait] = useState(false);
  const [speaking, speak] = useState(false);
  const [error, warn] = useState("");
  const [answer, set] = useState("");
  const job = useRef<AbortController | null>(null);
  useEffect(() => () => job.current?.abort(), [roomId, lang]);
  useEffect(() => {
    wait(false);
    warn("");
  }, [lang]);
  function write(value: string) {
    set(value);
    warn("");
  }
  async function ask(
    context: Omit<Turn, "answer" | "language" | "consent">,
    value: string,
  ) {
    if (!consent || local || !value) return;
    const controller = new AbortController();
    job.current = controller;
    wait(true);
    try {
      const input: Turn = {
        ...context,
        answer: value,
        language: lang,
        consent: true,
      };
      const token = await accessToken();
      const res = await fetch("/api/rooms/" + roomId + "/guide", {
        method: "POST",
        signal: controller.signal,
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + token,
        },
        body: JSON.stringify(input),
      });
      if (res.status === 401 || res.status === 403)
        throw new DOMException("Check room access", "NotAllowedError");
      if (!res.ok) throw Error();
      const result = parseTurn(input, await res.json());
      controller.signal.throwIfAborted();
      return result;
    } finally {
      if (!controller.signal.aborted) wait(false);
    }
  }
  function input(label: string, placeholder: string, numeric = false) {
    return (
      <>
        <label className={m.field}>
          {label}
          <textarea
            disabled={busy || speaking}
            rows={numeric ? 1 : 3}
            inputMode={numeric ? "numeric" : "text"}
            value={answer}
            maxLength={2000}
            onChange={(e) => write(e.target.value)}
            placeholder={placeholder}
            dir="auto"
          />
        </label>
        <div className={s.speak}>
          <Voice
            hi={lang === "hi"}
            command
            guided
            uiLanguage={lang}
            enabled
            disabled={busy}
            onActive={speak}
            onText={(text) => write([answer, text].filter(Boolean).join(" "))}
          />
        </div>
        {local ? (
          <small className={s.centerHint}>
            {t(
              "The mic sends your voice to Sarvam for typing.",
              "माइक से आपकी आवाज़ लिखने के लिए Sarvam को भेजी जाती है।",
            )}
          </small>
        ) : (
          <div className={s.dictationNote}>
            <small className={s.centerHint}>
              {t(
                "The mic sends your voice to Sarvam for typing.",
                "माइक से आपकी आवाज़ लिखने के लिए Sarvam को भेजी जाती है।",
              )}
            </small>
            <button
              type="button"
              aria-pressed={consent}
              disabled={busy || speaking}
              onClick={() => {
                allow(!consent);
                warn("");
              }}
            >
              {consent
                ? t(
                    "Sharing text and layout with Sarvam · Turn off",
                    "विवरण और नक्शा Sarvam को भेजेंगे · बंद करें",
                  )
                : t(
                    "Use Sarvam for text and layout too",
                    "विवरण और नक्शा भी Sarvam को भेजें",
                  )}
            </button>
          </div>
        )}
        {busy && (
          <small role="status">
            {t("Listening to your answer…", "आपका जवाब समझ रहे हैं…")}
          </small>
        )}
        {error && <p role="alert">{error}</p>}
      </>
    );
  }
  function reset() {
    job.current?.abort();
    write("");
    wait(false);
    speak(false);
    allow(false);
  }
  return {
    t,
    lang,
    answer,
    write,
    ask,
    input,
    warn,
    reset,
    consent,
    allow,
    error,
    speaking,
    speak,
    thinking: busy,
    busy: busy || speaking,
    ai: consent && !local,
    unavailable: t(
      "I couldn’t reach Sarvam. Retry or turn off sharing and type your answer.",
      "Sarvam से संपर्क नहीं हुआ। फिर कोशिश करें या अनुमति हटाकर लिखें।",
    ),
  };
}
