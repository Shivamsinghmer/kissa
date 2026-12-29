import { roomText } from "../roomText";
import { useStoryLanguage } from "../StoryLanguage";
import type { Language } from "../../../lib/languages";
import { Mic, Square, LoaderCircle, X } from "lucide-react";
import { useRef, useEffect, useState } from "react";

// Permission is requested only on the microphone button. No clip is persisted.
export function Voice({
  hi,
  onText,
  command = false,
  onActive,
  guided = false,
  enabled = true,
  disabled = false,
  uiLanguage,
}: {
  hi: boolean;
  onText: (text: string, language?: Language, engine?: string) => void;
  guided?: boolean;
  enabled?: boolean;
  disabled?: boolean;
  uiLanguage?: Language;
  command?: boolean;
  onActive?: (value: boolean) => void;
}) {
  const { lang, auto, ui } = useStoryLanguage();
  const t = (en: string, hindi: string) =>
    roomText(uiLanguage ?? (hi ? "hi" : ui), en, hindi);
  const [needPermission, ask] = useState(false);
  const [phase, set] = useState<
    "idle" | "starting" | "recording" | "sending" | "error"
  >("idle");
  const current = useRef<MediaRecorder | null>(null);
  const session = useRef<AbortController | null>(null);
  const timer = useRef(0);
  const retry = useRef<Blob | null>(null);
  function cancel() {
    session.current?.abort();
    clearTimeout(timer.current);
    current.current?.stream.getTracks().forEach((t) => t.stop());
    current.current = null;
    retry.current = null;
    set("idle");
    onActive?.(false);
  }
  useEffect(
    () => () => {
      session.current?.abort();
      clearTimeout(timer.current);
      current.current?.stream.getTracks().forEach((t) => t.stop());
      onActive?.(false);
    },
    [],
  );
  async function transcribe(clip: Blob, job: AbortController) {
    set("sending");
    onActive?.(true);
    try {
      if (!clip.size || clip.size > 3900000) throw Error();
      retry.current = clip;
      const body = new FormData();
      if (!auto) body.set("source", lang);
      body.set(
        "file",
        clip,
        clip.type.includes("mp4")
          ? "voice.mp4"
          : clip.type.includes("ogg")
            ? "voice.ogg"
            : "voice.webm",
      );
      const res = await fetch("/api/memory", {
        method: "POST",
        body,
        signal: job.signal,
      });
      if (!res.ok) throw Error();
      const { text, language, engine } = await res.json();
      if (typeof text !== "string" || !text.trim()) throw Error();
      if (!job.signal.aborted) {
        onText(guided ? text : text.slice(0, 500), language, engine);
        retry.current = null;
        set("idle");
      }
    } catch {
      if (!job.signal.aborted) set("error");
    } finally {
      if (!job.signal.aborted) onActive?.(false);
    }
  }
  function stop(recorder: MediaRecorder) {
    if (recorder.state !== "recording") return;
    clearTimeout(timer.current);
    set("sending");
    recorder.stop();
  }
  async function start() {
    if (current.current) {
      stop(current.current);
      return;
    }
    const job = new AbortController();
    session.current = job;
    retry.current = null;
    onActive?.(true);
    set("starting");
    let stream: MediaStream | undefined;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (job.signal.aborted) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      const recorder = new MediaRecorder(stream);
      current.current = recorder;
      const chunks: Blob[] = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size) chunks.push(e.data);
      };
      recorder.onerror = () => {
        if (job.signal.aborted) return;
        cancel();
        set("error");
      };
      recorder.onstop = () => {
        recorder.stream.getTracks().forEach((t) => t.stop());
        if (job.signal.aborted || current.current !== recorder) return;
        current.current = null;
        clearTimeout(timer.current);
        void transcribe(new Blob(chunks, { type: recorder.mimeType }), job);
      };
      recorder.start();
      set("recording");
      timer.current = window.setTimeout(() => {
        stop(recorder);
      }, 24000);
    } catch {
      if (session.current === job) current.current = null;
      stream?.getTracks().forEach((t) => t.stop());
      if (!job.signal.aborted) {
        set("error");
        onActive?.(false);
      }
    }
  }
  const translated = (uiLanguage ?? ui) !== "en" && !hi;
  const recording = phase === "recording",
    busy = phase === "starting" || phase === "sending";
  return (
    <>
      <button
        type="button"
        aria-label={
          guided
            ? undefined
            : recording
              ? t("Stop recording", "रोकें")
              : translated
                ? t("Tap to speak", "बोलने के लिए दबाएँ")
                : command
                  ? hi
                    ? "कमरे का निर्देश बोलें"
                    : "Record scene command"
                  : hi
                    ? "बोलें"
                    : "Record voice"
        }
        aria-pressed={recording}
        title={
          guided
            ? undefined
            : recording
              ? t("Stop recording", "रोकें")
              : translated
                ? t("Tap to speak", "बोलने के लिए दबाएँ")
                : hi
                  ? "बोलें"
                  : "Record voice"
        }
        disabled={busy || disabled}
        onClick={() => {
          if (!enabled) {
            ask(true);
            return;
          }
          ask(false);
          void start();
        }}
      >
        {busy ? <LoaderCircle /> : recording ? <Square /> : <Mic />}
        {guided &&
          (busy
            ? t("Processing your voice…", "आवाज़ समझ रहे हैं…")
            : recording
              ? t("Tap again to stop", "रोकने के लिए फिर दबाएँ")
              : t("Tap to speak", "बोलने के लिए दबाएँ"))}
      </button>
      {guided && needPermission && !enabled && (
        <small role="status">
          {t(
            "Allow access to speak, or type below.",
            "बोलने के लिए अनुमति दें या लिखें।",
          )}
        </small>
      )}
      {(recording || busy || retry.current) && (
        <button
          type="button"
          onClick={cancel}
          aria-label={t("Cancel recording", "रिकॉर्डिंग रद्द करें")}
        >
          <X size={18} />
        </button>
      )}
      {phase === "error" && retry.current && (
        <button
          type="button"
          disabled={!enabled || disabled}
          onClick={() => transcribe(retry.current!, session.current!)}
        >
          {t("Retry clip", "फिर भेजें")}
        </button>
      )}
      {phase === "error" && (
        <small role="alert">
          {t("Voice unavailable. Try typing.", "आवाज़ नहीं मिली। लिखकर देखें।")}
        </small>
      )}
    </>
  );
}
