"use client";
import { useState } from "react";
import { names, type Language } from "../../lib/languages";
import type { VoiceMemory } from "../../lib/voices";
import { translate } from "./StoryLanguage";

/**
 * The whole room in the language the reader chose, while every voice stays in
 * the language the person actually spoke. Nothing is translated until a row is
 * opened, one row at a time, so a room with twenty memories does not fire
 * twenty requests at once.
 */
export function RoomLanguage({
  voices,
  target,
  live,
  onPick,
}: {
  voices: VoiceMemory[];
  target: Language;
  live: boolean;
  onPick: (objectId: string) => void;
}) {
  const [shown, setShown] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [failed, setFailed] = useState<Record<string, true>>({});

  const ready = (memory: VoiceMemory) =>
    memory.language === target
      ? memory.original
      : (shown[memory.objectId] ??
        (target === "en" ? memory.translation : undefined));

  async function reveal(memory: VoiceMemory) {
    if (busy || ready(memory)) return;
    setBusy(memory.objectId);
    try {
      const text = await translate(memory.original, memory.language, target, live);
      setShown((kept) => ({ ...kept, [memory.objectId]: text }));
    } catch {
      setFailed((kept) => ({ ...kept, [memory.objectId]: true }));
    } finally {
      setBusy(null);
    }
  }

  return (
    <section
      className="room-language"
      aria-label={
        target === "hi" ? "सारा आँगन, तुम्हारी भाषा में" : "The whole room, in your language"
      }
    >
      <header>
        <b>
          {target === "hi"
            ? "सारा आँगन, तुम्हारी भाषा में"
            : "The whole room, in your language"}
        </b>
        <span>{names[target][0]}</span>
      </header>
      <ul>
        {voices.map((memory) => {
          const text = ready(memory);
          return (
            <li key={memory.objectId}>
              <button
                onClick={() => {
                  onPick(memory.objectId);
                  reveal(memory);
                }}
              >
                <span className="who">
                  {memory.speaker}
                  <em>{memory.relation}</em>
                </span>
                <span className="said" dir="auto">
                  {text ??
                    (failed[memory.objectId]
                      ? live
                        ? "Translation failed. Try again."
                        : "Needs a Sarvam key to translate."
                      : busy === memory.objectId
                        ? "Translating…"
                        : "Translate this one")}
                </span>
                {text && text !== memory.original && (
                  <span className="original" dir="auto">
                    {memory.original}
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
      <p className="note">
        {target === "hi"
          ? "आवाज़ हर किसी की अपनी भाषा में रहती है।"
          : "The voice stays in the language the person spoke."}
      </p>
    </section>
  );
}
