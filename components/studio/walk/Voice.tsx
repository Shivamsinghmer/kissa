import { Mic, Square, LoaderCircle } from "lucide-react";
import { useRef, useEffect, useState } from "react";

// Permission is requested only on the microphone button. No clip is persisted.
export function Voice({
  hi,
  onText,
}: {
  hi: boolean;
  onText: (text: string) => void;
}) {
  const [phase, set] = useState<
    "idle" | "starting" | "recording" | "sending" | "error"
  >("idle");
  const current = useRef<MediaRecorder | null>(null);
  const session = useRef<AbortController | null>(null);
  const timer = useRef(0);
  useEffect(
    () => () => {
      session.current?.abort();
      clearTimeout(timer.current);
      current.current?.stream.getTracks().forEach((t) => t.stop());
    },
    [],
  );
  async function start() {
    if (current.current?.state === "recording") {
      current.current.stop();
      return;
    }
    const job = new AbortController();
    session.current = job;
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
      recorder.onstop = async () => {
        clearTimeout(timer.current);
        recorder.stream.getTracks().forEach((t) => t.stop());
        if (job.signal.aborted) return;
        set("sending");
        try {
          const body = new FormData();
          body.set(
            "file",
            new Blob(chunks, { type: recorder.mimeType }),
            recorder.mimeType.includes("mp4") ? "voice.mp4" : "voice.webm",
          );
          const res = await fetch("/api/memory", {
            method: "POST",
            body,
            signal: job.signal,
          });
          if (!res.ok) throw Error();
          const { text } = await res.json();
          if (!job.signal.aborted) {
            onText(text.slice(0, 500));
            set("idle");
          }
        } catch {
          if (!job.signal.aborted) set("error");
        }
      };
      recorder.start();
      set("recording");
      timer.current = window.setTimeout(() => {
        if (recorder.state === "recording") recorder.stop();
      }, 24000);
    } catch {
      stream?.getTracks().forEach((t) => t.stop());
      if (!job.signal.aborted) set("error");
    }
  }
  const recording = phase === "recording",
    busy = phase === "starting" || phase === "sending";
  return (
    <>
      <button
        type="button"
        aria-label={
          recording
            ? hi
              ? "रोकें"
              : "Stop recording"
            : hi
              ? "बोलें"
              : "Record voice"
        }
        aria-pressed={recording}
        disabled={busy}
        onClick={start}
      >
        {busy ? <LoaderCircle /> : recording ? <Square /> : <Mic />}
      </button>
      {phase === "error" && (
        <small role="alert">
          {hi
            ? "आवाज़ नहीं मिली। लिखकर देखें।"
            : "Voice unavailable. Try typing."}
        </small>
      )}
    </>
  );
}
