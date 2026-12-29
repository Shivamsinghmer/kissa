import {
  type RefObject,
  useImperativeHandle,
  useEffect,
  useRef,
  useState,
} from "react";
import { Square, Volume2 } from "lucide-react";
import { useStoryLanguage } from "../StoryLanguage";
import { roomText } from "../roomText";
import ui from "./walk.module.css";

export type ReadMemory = (walkId: string) => Promise<{
  text: string;
  language: string;
  url?: string;
} | null>;

// Mounted for exactly one walk target. A late response cannot start audio
// after the member walks away, changes floors or opens another object.
export function ListenMemory({
  id,
  read,
  stop,
  shortcut,
}: {
  id: string;
  read: ReadMemory;
  shortcut?: RefObject<HTMLButtonElement | null>;
  stop?: RefObject<(() => void) | null>;
}) {
  const { ui: locale } = useStoryLanguage();
  const t = (en: string, hi: string) => roomText(locale, en, hi);
  const [state, set] = useState<
    "ready" | "waiting" | "playing" | "empty" | "failed"
  >("ready");
  const [caption, show] = useState("");
  const current = useRef<AbortController | null>(null);
  useEffect(() => () => current.current?.abort(), []);
  useImperativeHandle(stop, () => () => {
    if (current.current) void toggle();
  });
  const busy = state === "waiting" || state === "playing";
  async function toggle() {
    if (current.current) {
      current.current.abort();
      current.current = null;
      show("");
      set("ready");
      return;
    }
    const job = new AbortController();
    current.current = job;
    const { signal } = job;
    const finish = (status: typeof state) => {
      if (signal.aborted) return;
      current.current = null;
      set(status);
      if (status === "ready") show("");
      job.abort();
    };
    show("");
    set("waiting");
    try {
      const memory = await read(id);
      if (signal.aborted) return;
      if (!memory) {
        finish("empty");
        return;
      }
      show(memory.text);
      if (memory.url) {
        const audio = new Audio(memory.url);
        audio.onended = () => finish("ready");
        audio.onerror = () => finish("failed");
        signal.addEventListener("abort", () => {
          audio.onended = audio.onerror = null;
          audio.pause();
          audio.removeAttribute("src");
        });
        await audio.play();
        if (!signal.aborted) set("playing");
      } else {
        // Keep private text on this device. Never send it to a network voice.
        const synth = window.speechSynthesis;
        const voice = synth
          ?.getVoices()
          .find(
            (v) =>
              v.localService && v.lang.split(/[-_]/)[0] === memory.language,
          );
        if (!voice) {
          finish("failed");
          return;
        }
        const line = new SpeechSynthesisUtterance(memory.text);
        line.voice = voice;
        line.lang = voice.lang;
        line.onend = () => finish("ready");
        line.onerror = () => finish("failed");
        signal.addEventListener("abort", () => {
          line.onend = line.onerror = null;
          synth.cancel();
        });
        set("playing");
        synth.speak(line);
      }
    } catch {
      finish("failed");
    }
  }
  return (
    <div className={ui.listen}>
      <button ref={shortcut} aria-keyshortcuts={shortcut ? "L" : undefined} type="button" onClick={toggle} aria-pressed={busy}>
        {busy ? <Square /> : <Volume2 />}
        {busy
          ? t("Stop memory", "याद रोकें")
          : t("Listen to memory", "याद सुनें")}
      </button>
      <div role="status">
        {state === "waiting" && t("Finding the memory…", "याद ढूँढ रहे हैं…")}
        {state === "empty" &&
          t(
            "No memory yet. Open the object to share one.",
            "अभी कोई याद नहीं है। जोड़ने के लिए चीज़ खोलें।",
          )}
        {state === "failed" &&
          t("Couldn’t play this memory.", "यह याद नहीं सुन पाए।")}
        {caption && <div dir="auto">{caption}</div>}
      </div>
    </div>
  );
}
