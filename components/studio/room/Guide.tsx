"use client";

import { roomText } from "../roomText";
import { useApp } from "../../i18n/AppProviders";
import { useEffect, useState, type ReactNode } from "react";
import { Volume2, ChevronDown, BookHeart, ArrowRight } from "lucide-react";
import type { FamilyTarget } from "../../../lib/placement/family";
import s from "./room.module.css";
import "./guided-motion.css";

export function Prompt({
  text,
  mithu = false,
  listenRef,
  onSpeaking,
}: {
  text: string;
  mithu?: boolean;
  listenRef?: React.Ref<HTMLButtonElement>;
  onSpeaking?: (value: boolean) => void;
}) {
  const { lang } = useApp();
  const t = (en: string, hindi: string) => roomText(lang, en, hindi);
  const [enabled, enable] = useState(false);
  const [playing, play] = useState(false);
  useEffect(() => {
    if (!("speechSynthesis" in window)) return;
    enable(true);
    play(false);
    return () => {
      speechSynthesis.cancel();
      onSpeaking?.(false);
    };
  }, [text, lang, onSpeaking]);
  return (
    <div className={s.prompt}>
      <h2>{text}</h2>
      {enabled && (
        <button
          ref={listenRef}
          onClick={() => {
            speechSynthesis.cancel();
            if (playing) {
              play(false);
              onSpeaking?.(false);
              return;
            }
            const words = new SpeechSynthesisUtterance(text);
            words.lang = lang + "-IN";
            // Device synthesis is independent of the hosted interview voice.
            words.rate = mithu ? 1.15 : 0.88;
            if (mithu) words.pitch = 1.42;
            words.onstart = () => onSpeaking?.(true);
            words.onend = words.onerror = () => {
              play(false);
              onSpeaking?.(false);
            };
            play(true);
            speechSynthesis.speak(words);
          }}
        >
          <Volume2 size={19} />
          {playing ? t("Stop", "रोकें") : t("Listen", "सुनें")}
        </button>
      )}
    </div>
  );
}

export function Disclosure({
  title,
  children,
  icon,
  startOpen = false,
  active = false,
}: {
  title: string;
  children: ReactNode;
  icon: ReactNode;
  startOpen?: boolean;
  active?: boolean;
}) {
  const [open, toggle] = useState(startOpen);
  return (
    <div className={"t-acc " + s.disclosure} data-open={open}>
      <button
        type="button"
        className="t-acc-head"
        aria-expanded={open}
        disabled={active}
        onClick={() => toggle(!open)}
      >
        {icon}
        <span>{title}</span>
        <span className="t-acc-chevron">
          <ChevronDown size={22} />
        </span>
      </button>
      <div className="t-acc-panel" inert={!open} aria-hidden={!open}>
        <div className="t-acc-panel-inner">{children}</div>
      </div>
    </div>
  );
}

export function MemoryIndex({
  targets,
  startOpen,
  visit,
  children,
}: {
  targets: FamilyTarget[];
  startOpen: boolean;
  visit: (id: string) => void;
  children: ReactNode;
}) {
  const { lang } = useApp();
  const t = (en: string, hindi: string) => roomText(lang, en, hindi);
  return (
    <Disclosure
      title={t("Hear or share a memory", "यादें सुनें या सुनाएँ")}
      startOpen={startOpen}
      icon={<BookHeart />}
    >
      <div className={s.index}>
        <p>
          {t("What is the memory about?", "किस चीज़ से आपकी याद जुड़ी है?")}
        </p>
        {children}
        {targets.map((item) => (
          <button
            type="button"
            aria-haspopup="dialog"
            key={item.id}
            onClick={() => visit(item.id)}
          >
            <bdi>{item.title}</bdi>
            <ArrowRight size={18} />
          </button>
        ))}
      </div>
    </Disclosure>
  );
}
