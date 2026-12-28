"use client";

import { useEffect, useRef, useState } from "react";
import { names, type Language } from "../../lib/languages";
import { Mic, Volume2, Square } from "lucide-react";
import { LanguagePicker } from "./LanguagePicker";
import { entryPhrase } from "./entryPhrase";
import { useApp } from "../i18n/AppProviders";
import { StoryLanguage } from "../studio/StoryLanguage";
import { Voice } from "../studio/walk/Voice";
import s from "./entry.module.css";

// Personal text is opt-in and limited to the current place name. Never
// forward it to a network voice or read a sample, address or sign-in code.
export function Listen({
  text,
  place,
  disabled = false,
}: {
  text: string;
  place?: { value: string; language?: Language };
  disabled?: boolean;
}) {
  const { lang, t } = useApp();
  const name = place?.value.trim();
  const words = name || text;
  const language = name ? (place?.language ?? lang) : lang;
  const [available, enable] = useState(false);
  const [speaking, set] = useState(false);
  const [failed, fail] = useState(false);
  const current = useRef<SpeechSynthesisUtterance | null>(null);
  function stop() {
    if (!current.current) return;
    current.current = null;
    speechSynthesis.cancel();
  }
  useEffect(() => {
    if (!("speechSynthesis" in window)) return;
    enable(true);
    set(false);
    fail(false);
    return stop;
  }, [language, words, disabled]);
  if (!available) return null;

  function play() {
    if (speaking) {
      stop();
      set(false);
      return;
    }
    fail(false);
    const line = new SpeechSynthesisUtterance(words);
    line.lang = language + "-IN";
    if (name) {
      const voices = speechSynthesis
        .getVoices()
        .filter(
          (v) =>
            v.localService &&
            v.lang.toLowerCase().split(/[-_]/)[0] === language,
        );
      const voice =
        voices.find((v) => v.lang.toLowerCase() === line.lang.toLowerCase()) ??
        voices[0];
      if (!voice) {
        fail(true);
        return;
      }
      line.voice = voice;
      line.lang = voice.lang;
    }
    line.rate = 0.87;
    line.onend = line.onerror = (event: SpeechSynthesisEvent) => {
      if (current.current !== line) return;
      current.current = null;
      set(false);
      fail(event.type === "error");
    };
    current.current = line;
    set(true);
    speechSynthesis.speak(line);
  }
  return (
    <>
      <button
        className={s.listen}
        type="button"
        onClick={play}
        disabled={disabled}
      >
        {speaking ? <Square size={17} /> : <Volume2 size={21} />}
        {speaking ? t.pause : t.listen}
        {name && " · " + t.title}
      </button>
      {failed && (
        <small role="status">
          {names[language][1]} · {t.unavailable}
        </small>
      )}
    </>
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
  write: (value: string, language?: Language) => void;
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
              onText={(text, language) => {
                write(text.trim().slice(0, limit), language);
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
