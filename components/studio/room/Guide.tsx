"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Volume2, ChevronDown, BookHeart, ArrowRight } from "lucide-react";
import type { FamilyTarget } from "../../../lib/placement/family";
import s from "./room.module.css";
import "./guided-motion.css";

export function Prompt({ text, hi }: { text: string; hi: boolean }) {
  const [enabled, enable] = useState(false);
  const [playing, play] = useState(false);
  useEffect(() => {
    if (!("speechSynthesis" in window)) return;
    enable(true);
    play(false);
    return () => speechSynthesis.cancel();
  }, [text, hi]);
  return (
    <div className={s.prompt}>
      <h2>{text}</h2>
      {enabled && (
        <button
          onClick={() => {
            speechSynthesis.cancel();
            if (playing) {
              play(false);
              return;
            }
            const words = new SpeechSynthesisUtterance(text);
            words.lang = hi ? "hi-IN" : "en-IN";
            words.rate = 0.88;
            words.onend = words.onerror = () => play(false);
            play(true);
            speechSynthesis.speak(words);
          }}
        >
          <Volume2 size={19} />
          {playing ? (hi ? "रोकें" : "Stop") : hi ? "सुनें" : "Listen"}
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
      <div className="t-acc-panel" inert={!open}>
        <div className="t-acc-panel-inner">{children}</div>
      </div>
    </div>
  );
}

export function MemoryIndex({
  targets,
  hi,
  visit,
  children,
}: {
  targets: FamilyTarget[];
  hi: boolean;
  visit: (id: string) => void;
  children: ReactNode;
}) {
  return (
    <Disclosure
      title={hi ? "यादें सुनें या सुनाएँ" : "Hear or share a memory"}
      icon={<BookHeart />}
    >
      <div className={s.index}>
        <p>
          {hi ? "किस चीज़ से आपकी याद जुड़ी है?" : "What is the memory about?"}
        </p>
        {children}
        {targets.map((item) => (
          <button key={item.id} onClick={() => visit(item.id)}>
            <bdi>{item.title}</bdi>
            <ArrowRight size={18} />
          </button>
        ))}
      </div>
    </Disclosure>
  );
}
