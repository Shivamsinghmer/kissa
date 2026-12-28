"use client";

import { useEffect, useState } from "react";
import { Mic, Volume2, Square } from "lucide-react";
import { LanguagePicker } from "./LanguagePicker";
import { entryPhrase } from "./entryPhrase";
import { useApp } from "../i18n/AppProviders";
import { StoryLanguage } from "../studio/StoryLanguage";
import { Voice } from "../studio/walk/Voice";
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
      <LanguagePicker
        variant="field"
        value={lang}
        choose={setLang}
        label={entryPhrase(lang, "Choose a language", "भाषा चुनें")}
      />
      <Listen text={[t.signPrompt, t.email, t.send].join(". ")} />
    </div>
  );
}

/** A short, opt-in Saaras clip only fills the field. The user still submits it. */
export function SpeakName({
  write,
  limit,
  active,
  onActive,
  busy,
}: {
  write: (value: string) => void;
  limit: number;
  active: boolean;
  onActive: (active: boolean) => void;
  busy: boolean;
}) {
  const { lang, live } = useApp();
  const hi = lang === "hi";
  const t = (english: string, hindi: string) =>
    entryPhrase(lang, english, hindi);
  const [open, expand] = useState(false);
  const [review, showReview] = useState(false);
  if (!live) return null;
  return (
    <div className={s.sayName}>
      <button
        type="button"
        disabled={busy || active}
        aria-expanded={open}
        onClick={() => expand(!open)}
      >
        <Mic size={21} />
        {open ? t("Use keyboard", "लिखें") : t("Say the name", "नाम बोलें")}
      </button>
      {open && !busy && (
        <>
          <p>
            {t(
              "Tap the mic, say the name, then tap again to send the clip to Sarvam for transcription.",
              "माइक दबाएँ और नाम बोलें। दोबारा दबाने पर आवाज़ को शब्दों में बदलने के लिए Sarvam को भेजा जाएगा।",
            )}
          </p>
          <StoryLanguage.Provider
            value={{ lang, ui: lang, auto: true, target: lang }}
          >
            <Voice
              hi={hi}
              onActive={onActive}
              onText={(text) => {
                write(text.trim().slice(0, limit));
                expand(false);
                showReview(true);
              }}
            />
          </StoryLanguage.Provider>
        </>
      )}
      {review && !open && (
        <p role="status">
          {t(
            "Check the name above before continuing.",
            "आगे बढ़ने से पहले नाम जाँच लें।",
          )}
        </p>
      )}
    </div>
  );
}
