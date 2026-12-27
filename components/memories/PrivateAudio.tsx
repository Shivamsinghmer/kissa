"use client";

import { useEffect, useRef, useState } from "react";
import { isMemoryAccessError } from "../../lib/memories/load";
import type { MemoryMessages } from "../../lib/memories/messages";
import { CircleAlert, LoaderCircle, LockKeyhole, Mic, Pause, Play, Square, Trash2, X } from "lucide-react";
import styles from "./PrivateAudio.module.css";

export type Take = {
  blob: Blob;
  duration: number;
  allowed: boolean;
  audioRef?: string;
};

const limit = 60;
function time(seconds: number) {
  const whole = Math.max(0, Math.floor(seconds));
  return Math.floor(whole / 60) + ":" + String(whole % 60).padStart(2, "0");
}

function release(stream: MediaStream) {
  stream.getTracks().forEach((track) => track.stop());
}

// A mounted capture owns the permission request, tracks and deadline together.
function Capture({ finish, messages }: {
  finish: (take?: Take, error?: string) => void;
  messages: MemoryMessages;
}) {
  const done = useRef(finish);
  useEffect(() => { done.current = finish; }, [finish]);
  const stop = useRef<() => void>(() => {});
  const meter = useRef<HTMLSpanElement>(null);
  const [elapsed, setElapsed] = useState<number | null>(null);

  useEffect(() => {
    let disposed = false;
    let stream: MediaStream | undefined;
    let recorder: MediaRecorder | undefined;
    let context: AudioContext | undefined;
    let deadline = 0;
    let tick = 0;
    const chunks: Blob[] = [];

    function cleanup() {
      disposed = true;
      window.clearInterval(tick);
      window.clearTimeout(deadline);
      if (recorder?.state === "recording") recorder.stop();
      if (stream) release(stream);
      void context?.close().catch(() => {});
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", cancel);
    }
    function cancel() {
      cleanup();
      done.current(undefined, messages.recordingCancelled);
    }
    function onHide() {
      if (document.hidden) cancel();
    }
    async function begin() {
      if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
        done.current(undefined, messages.recordingUnavailable);
        return;
      }
      try {
        const input = await navigator.mediaDevices.getUserMedia({ audio: true });
        if (disposed) return release(input);
        stream = input;
        const device = new MediaRecorder(input, { audioBitsPerSecond: 96000 });
        recorder = device;
        device.ondataavailable = ({ data }) => { if (data.size) chunks.push(data); };
        device.onerror = () => {
          if (disposed) return;
          cleanup();
          done.current(undefined, messages.recordingStopped);
        };
        const start = performance.now();
        let duration = 0;
        const seconds = () => Math.min(limit, (performance.now() - start) / 1000);
        stop.current = () => {
          if (device.state !== "recording") return;
          duration = seconds();
          device.stop();
          release(input);
        };
        device.onstop = () => {
          if (disposed) return;
          cleanup();
          const blob = new Blob(chunks, { type: device.mimeType || chunks[0]?.type });
          if (!blob.size || !blob.type.startsWith("audio/") || blob.size > 4194304) {
            done.current(undefined, messages.takeUnusable);
          } else {
            done.current({ blob, duration: duration || seconds(), allowed: false });
          }
        };
        device.start();
        setElapsed(0);
        deadline = window.setTimeout(stop.current, limit * 1000);

        // Level metering is optional, including on low-motion devices.
        let sample: (() => void) | undefined;
        if (!matchMedia("(prefers-reduced-motion: reduce)").matches && window.AudioContext) {
          try {
            context = new AudioContext();
            const analyser = context.createAnalyser();
            context.createMediaStreamSource(input).connect(analyser);
            analyser.fftSize = 512;
            const values = new Float32Array(analyser.fftSize);
            sample = () => {
              analyser.getFloatTimeDomainData(values);
              const peak = Math.max(...values);
              meter.current?.style.setProperty("--level", String(Math.min(1, .12 + peak * 5)));
            };
          } catch { /* A timer alone is sufficient to record. */ }
        }
        tick = window.setInterval(() => { setElapsed(seconds()); sample?.(); }, 100);
      } catch (error) {
        if (disposed) return;
        cleanup();
        done.current(undefined, error instanceof DOMException && error.name === "NotAllowedError"
          ? messages.microphoneOff : messages.microphoneError);
      }
    }
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", cancel);
    // Strict Mode may immediately dispose the first mount.
    queueMicrotask(() => { if (!disposed) void begin(); });
    return () => { if (!disposed) cleanup(); };
  }, []);

  return <div className={styles.row}>
    {elapsed === null ? <strong role="status">{messages.waitingMicrophone}</strong> : <>
      <button type="button" className={styles.disc} aria-label={messages.stopRecording} onClick={() => stop.current()}>
        <Square size={16} fill="currentColor" />
      </button>
      <div className={styles.info}>
        <strong role="status">{messages.recording}</strong>
        <span className={styles.clock} role="timer">{time(elapsed)} / 1:00</span>
      </div>
      <span ref={meter} className={styles.meter} aria-hidden="true">
        {[8, 17, 24, 13, 27, 18, 8].map((height, i) => <i key={i} style={{ height }} />)}
      </span>
    </>}
    <button type="button" className={styles.minor} aria-label={messages.cancelRecording} onClick={() => finish()}>
      <X size={18} />
    </button>
  </div>;
}

export function VoicePlayer({ source, active, activate, disabled, remove, onAccessLost, messages }: {
  source: Take | (() => Promise<string>);
  active: boolean;
  activate: () => void;
  disabled: boolean;
  remove?: () => void;
  onAccessLost?: () => void;
  messages: MemoryMessages;
}) {
  const local = typeof source !== "function";
  const [status, setStatus] = useState<"idle" | "loading" | "playing" | "error">("idle");
  const [position, seek] = useState(0);
  const [length, setLength] = useState(local ? source.duration : 0);
  const playing = useRef<HTMLAudioElement | null>(null);

  function reset() {
    const player = playing.current;
    if (!player) return;
    playing.current = null;
    player.onerror = player.onended = player.ontimeupdate = player.ondurationchange = null;
    player.pause();
    if (player.src.startsWith("blob:")) URL.revokeObjectURL(player.src);
    player.removeAttribute("src");
    player.load();
  }
  useEffect(() => {
    if (!active || disabled) {
      reset();
      seek(0);
      setStatus("idle");
    }
  }, [active, disabled]);
  useEffect(() => {
    function stopOnHide() {
      reset();
      setStatus("idle");
      seek(0);
    }
    window.addEventListener("pagehide", stopOnHide);
    return () => {
      window.removeEventListener("pagehide", stopOnHide);
      reset();
    };
  }, []);

  async function toggle() {
    if (playing.current) {
      reset();
      setStatus("idle");
      return;
    }
    activate();
    const player = new Audio();
    player.preload = "none";
    playing.current = player;
    setStatus("loading");
    function fail() {
      if (playing.current !== player) return;
      reset();
      setStatus("error");
    }
    try {
      // Reauthorize every play/resume. An old or late response cannot start sound.
      const url = local ? URL.createObjectURL(source.blob) : await source();
      if (playing.current !== player) return;
      player.onerror = fail;
      player.ontimeupdate = () => {
        if (playing.current === player) seek(player.currentTime);
      };
      player.ondurationchange = () => {
        if (playing.current === player && Number.isFinite(player.duration)) setLength(player.duration);
      };
      player.onended = () => {
        if (playing.current !== player) return;
        reset();
        seek(0);
        setStatus("idle");
      };
      player.src = url;
      if (position && (!length || position < length)) player.currentTime = position;
      await player.play();
      if (playing.current === player) setStatus("playing");
    } catch (error) {
      // A response for a cancelled play or a previous object must not close the current panel.
      if (playing.current !== player) return;
      if (onAccessLost && isMemoryAccessError(error)) {
        reset();
        onAccessLost();
      } else fail();
    }
  }

  const name = local ? messages.previewName : messages.voiceName;
  const loading = status === "loading";
  return <div className={styles.player}>
    <div className={styles.row}>
      <button className={styles.disc} type="button" disabled={disabled} onClick={toggle}
        aria-label={(loading ? messages.cancelOpening
          : status === "playing" ? messages.pauseAudio : messages.playAudio).replace("{name}", name)}>
        {loading ? <LoaderCircle className={styles.spinner} size={19} /> :
          status === "playing" ? <Pause size={17} fill="currentColor" /> : <Play size={17} fill="currentColor" />}
      </button>
      <div className={styles.info}>
        <strong>{local ? messages.yourRecording : messages.voiceNote}</strong>
        <span className={styles.clock}>
          {loading ? messages.opening : status === "idle" && !position && !length ? messages.roomMembers :
            time(position) + (length ? " / " + time(length) : "")}
        </span>
      </div>
      {remove ? <button type="button" className={styles.minor} disabled={disabled} onClick={remove}
        aria-label={messages.removeRecording}><Trash2 size={17} /></button> : <LockKeyhole size={16} aria-label={messages.private} />}
    </div>
    {length > 0 && <progress aria-label={messages.playbackProgress} value={position} max={length} />}
    {status === "error" && <p role="alert">{local ? messages.previewError : messages.playbackError}</p>}
  </div>;
}

export function Recorder({ take, recording, busy, onChange, messages }: {
  take?: Take;
  recording: boolean;
  busy: boolean;
  onChange: (take?: Take, recording?: boolean) => void;
  messages: MemoryMessages;
}) {
  const [error, message] = useState<string>();
  return <div className={styles.recorder}>
    {recording ? <Capture messages={messages} finish={(clip, reason) => { message(reason); onChange(clip); }} /> :
      take ? <>
        <VoicePlayer source={take} active activate={() => {}} disabled={busy} remove={() => onChange()} messages={messages} />
        <button type="button" className={styles["t-check"]} role="checkbox" aria-checked={take.allowed}
          disabled={busy} onClick={() => onChange({ ...take, allowed: !take.allowed })}>
          <svg viewBox="-3 -3 16 16" aria-hidden="true" width="20" height="20">
            <path d="M1 5.52L3.92 9.17L9.17 1" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          {messages.shareVoice}
        </button>
      </> :
      <button type="button" disabled={busy} className={styles.record} onClick={() => { message(undefined); onChange(undefined, true); }}>
        <span className={styles.disc}><Mic size={21} /></span>
        <span className={styles.info}><strong>{messages.recordVoice}</strong>
          <span>{messages.recordingLimit}</span>
        </span>
      </button>}
    {error && <p role="alert"><CircleAlert size={16} /> {error}</p>}
  </div>;
}
