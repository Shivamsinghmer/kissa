import { Mic, Square, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { names, type Language } from "../../lib/languages";

type Recognizer = {
  lang: string;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
  onerror: () => void;
  onend: () => void;
};
type SpeechWindow = Window & {
  SpeechRecognition?: new () => Recognizer;
  webkitSpeechRecognition?: new () => Recognizer;
};

/** Explicit opt-in for browsers that offer dictation when Saaras is unavailable. */
export function BrowserDictation({ hi, language, onText, onActive }: {
  hi: boolean;
  language: Language;
  onText: (text: string, language: Language, engine: string) => void;
  onActive: (active: boolean) => void;
}) {
  const active = useRef<Recognizer | null>(null);
  const [state, set] = useState<"idle" | "listening" | "failed">("idle");
  const listening = state === "listening";
  useEffect(() => () => {
    const task = active.current;
    active.current = null;
    task?.abort();
    onActive(false);
  }, [onActive]);
  function cancel() {
    const task = active.current;
    active.current = null;
    task?.abort();
    onActive(false);
    set("idle");
  }
  function start() {
    if (active.current) return active.current.stop();
    const api = window as SpeechWindow;
    const Speech = api.SpeechRecognition ?? api.webkitSpeechRecognition;
    if (!Speech) return set("failed");
    if (!window.confirm(hi
      ? "ब्राउज़र आपकी आवाज़ अपनी सेवा को भेज सकता है। बोलना शुरू करें?"
      : "Your browser may send audio to its speech service. Start dictation in " + names[language][0] + "?")) return;
    try {
      const task = new Speech();
      active.current = task;
      task.lang = language + "-IN";
      task.onresult = (event) => {
        if (task !== active.current) return;
        const text = event.results[0]?.[0]?.transcript.trim();
        if (text) {
          onText(text.slice(0, 500), language, "browser");
          cancel();
        }
      };
      task.onend = task.onerror = () => {
        if (task !== active.current) return;
        active.current = null;
        set("failed");
        onActive(false);
      };
      task.start();
      set("listening");
      onActive(true);
    } catch {
      cancel();
      set("failed");
    }
  }
  return (
    <>
      <button type="button" aria-pressed={listening} onClick={start}
        title={listening ? (hi ? "रोकें" : "Stop recording") : (hi ? "कमरे का निर्देश बोलें" : "Record scene command")}>
        {listening ? <Square /> : <Mic />}
      </button>
      {listening && <button type="button" onClick={cancel} aria-label={hi ? "रिकॉर्डिंग रद्द करें" : "Cancel recording"}><X /></button>}
      {state === "failed" && <small role="alert">
        {hi ? "आवाज़ नहीं मिली। लिखकर देखें।" : "Dictation unavailable. Try typing or check microphone permissions."}
      </small>}
    </>
  );
}
