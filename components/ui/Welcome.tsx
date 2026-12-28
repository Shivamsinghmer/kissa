"use client";

import { useEffect, useState } from "react";
import { Volume2, Square } from "lucide-react";
import { useApp } from "../i18n/AppProviders";
import s from "./entry.module.css";

// Only Kissa's instructions. Never speak an address, OTP or private name.
export function Listen({ text }: { text: string }) {
  const { lang, t } = useApp();
  const [available, enable] = useState(false);
  const [speaking, set] = useState(false);
  useEffect(() => {
    if (!("speechSynthesis" in window)) return;
    enable(true);
    set(false);
    return () => speechSynthesis.cancel();
  }, [lang, text]);
  if (!available) return null;
  return (
    <button
      className={s.listen}
      type="button"
      onClick={() => {
        speechSynthesis.cancel();
        if (speaking) {
          set(false);
          return;
        }
        const line = new SpeechSynthesisUtterance(text);
        line.lang = lang + "-IN";
        line.rate = 0.87;
        line.onend = line.onerror = () => set(false);
        set(true);
        speechSynthesis.speak(line);
      }}
    >
      {speaking ? <Square size={17} /> : <Volume2 size={21} />}
      {speaking ? t.pause : t.listen}
    </button>
  );
}

export function Welcome() {
  const { lang, setLang, t } = useApp();
  return (
    <div className={s.welcome} role="group" aria-label={t.language}>
      {(["hi", "en"] as const).map((key) => (
        <button
          key={key}
          type="button"
          lang={key}
          aria-pressed={lang === key}
          onClick={() => setLang(key)}
        >
          {key === "hi" ? "हिन्दी" : "English"}
        </button>
      ))}
      <Listen text={[t.signPrompt, t.email, t.send].join(". ")} />
    </div>
  );
}
