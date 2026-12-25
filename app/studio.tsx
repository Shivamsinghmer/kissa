"use client";
import { Badge } from "./Badge";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { describeChanges } from "../lib/catalogue";
import { NextIntlClientProvider, useLocale, useTranslations } from "next-intl";
import { create } from "zustand";
import {
  Sun,
  Play,
  RotateCcw,
  Undo2,
  ArrowUp,
  Languages,
  AudioLines,
  Mic,
} from "lucide-react";
import { Scene, propose, schema } from "../lib/scene";
import {
  demoRoom,
  demoVoices,
  describedIds,
  objectIds,
  people,
  voiceFor,
  type VoiceMemory,
} from "../lib/voices";
const World = dynamic(() => import("./world"), { ssr: false });
const Login = dynamic(() => import("./login"), { ssr: false });
const messages = {
  en: {
    title: "Which place would you like to remember?",
    hint: "Describe a place or add a detail…",
    keep: "Keep changes",
    cancel: "Discard",
    empty: "Try a courtyard, three walls, a neem tree, two charpais or a radio.",
    local: "Local demo",
    preview: "Preview",
    undo: "Undo",
    saved: "Saved in this browser",
    failed: "Browser storage unavailable. Changes are temporary.",
    play: "Play voice",
    playAudio: "Play recording",
    translation: "In English",
    undescribed:
      "Nobody has described this yet. Speak about it and it fills in.",
    voiceNote: "This browser's voice, not Sarvam.",
    demoNote: "Sarvam voice, generated for this demo. Not a recording of a real relative.",
    close: "Close",
    room: "Our aangan",
    remembered: "remembered by",
    of: "of",
    addMemory: "Add a memory",
    describe: "Describe a detail",
    playRoom: "Play the room",
    stop: "Stop",
    notYet: "not yet remembered",
    peopleTitle: "Who remembers this room",
    save: "Save memory",
    saved_local: "Saved in this browser only. A live room keeps it privately.",
    speaking: "Playing",
    memoryFor: "Memory for",
    holdToSpeak: "Hold to speak",
    listening: "Listening…",
    transcribing: "Transcribing with Sarvam…",
    bySarvam: "Speech is transcribed by Sarvam",
    keepSaid: "Keep what I said",
    noMic: "No microphone here.",
  },
  hi: {
    title: "आप किस जगह को याद करना चाहेंगे?",
    hint: "किसी जगह के बारे में बताइए…",
    keep: "बदलाव रखें",
    cancel: "हटाएँ",
    empty: "आँगन, तीन दीवारें, नीम, दो चारपाई या रेडियो लिखें।",
    local: "स्थानीय डेमो",
    preview: "झलक",
    undo: "वापस लें",
    saved: "इस ब्राउज़र में सहेजा गया",
    failed: "ब्राउज़र में सहेज नहीं पाए। बदलाव अस्थायी हैं।",
    play: "आवाज़ सुनें",
    playAudio: "रिकॉर्डिंग सुनें",
    translation: "हिंदी में",
    undescribed:
      "इस पर अभी किसी ने कुछ नहीं कहा। जैसे ही कोई बोलेगा, यह भर जाएगा।",
    voiceNote: "इस ब्राउज़र की आवाज़, Sarvam की नहीं।",
    demoNote: "Sarvam से बनी डेमो आवाज़। यह किसी अपने की असली रिकॉर्डिंग नहीं है।",
    close: "बंद करें",
    room: "हमारा आँगन",
    remembered: "याद रखा है",
    of: "में से",
    addMemory: "याद जोड़ें",
    describe: "कोई ब्यौरा लिखें",
    playRoom: "पूरा कमरा सुनें",
    stop: "रोकें",
    notYet: "अभी याद नहीं",
    peopleTitle: "यह कमरा किसे याद है",
    save: "याद रखें",
    saved_local: "सिर्फ़ इस ब्राउज़र में सहेजा गया। असली कमरे में यह निजी तौर पर रहेगा।",
    speaking: "चल रहा है",
    memoryFor: "याद इसके लिए",
    holdToSpeak: "बोलने के लिए दबाए रखें",
    listening: "सुन रहे हैं…",
    transcribing: "Sarvam से लिखा जा रहा है…",
    bySarvam: "आवाज़ Sarvam से लिखी जाती है",
    keepSaid: "जो कहा उसे रखें",
    noMic: "यहाँ माइक्रोफ़ोन नहीं है।",
  },
};
const useHistory = create<{ steps: Scene[] }>(() => ({ steps: [demoRoom] }));
const storageKey = "kissa:demo:v1";
const historySchema = schema
  .array()
  .min(1)
  .max(9)
  .refine((steps) => steps[0].length === 0);
type Props = { live: boolean; auth: boolean };
export default function Studio(props: Props) {
  const [lang, set] = useState<"hi" | "en">("en");
  return (
    <NextIntlClientProvider
      locale={lang}
      messages={messages[lang]}
      timeZone="Asia/Kolkata"
    >
      <main lang={lang}>
        <Editor {...props} lang={lang} setLang={set} />
      </main>
    </NextIntlClientProvider>
  );
}
function VoiceCard({
  id,
  t,
  close,
  voices,
  scene,
  remember,
  compact,
}: {
  id: string;
  t: (key: string) => string;
  close: () => void;
  voices: VoiceMemory[];
  scene: Scene;
  remember: (objectId: string, text: string) => void;
  compact?: boolean;
}) {
  const voice = voiceFor(id, voices);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [line, setLine] = useState(voice?.translation ?? "");

  // The second language is Sarvam's translation of the original text, not a
  // string someone typed into the fixture. It only runs when the memory has
  // no translation already.
  useEffect(() => {
    if (!voice || voice.translation) return;
    let alive = true;
    const form = new FormData();
    form.set("text", voice.original);
    form.set("translate", "yes");
    form.set("target", voice.language === "hi" ? "en" : "hi");
    void fetch("/api/memory", { method: "POST", body: form })
      .then((res) => (res.ok ? res.json() : null))
      .then((body) => {
        if (alive && typeof body?.caption === "string") setLine(body.caption);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [voice]);
  const [engine, setEngine] = useState<"idle" | "sarvam" | "browser">("idle");

  /* Speaking a memory. Sarvam's speech model takes a whole clip rather than a
     stream, so holding the button records short clips back to back and sends
     each one as it closes. What has already been transcribed stays even if a
     later clip fails, and the last clip is not thrown away: the words wait in
     the card until someone keeps them. */
  const [listening, setListening] = useState(false);
  const [busy, setBusy] = useState(false);
  const [heard, setHeard] = useState("");
  const [micNote, setMicNote] = useState("");
  const stream = useRef<MediaStream | null>(null);
  const stopClip = useRef<(() => void) | null>(null);

  useEffect(
    () => () => {
      stopClip.current?.();
      stream.current?.getTracks().forEach((track) => track.stop());
    },
    [],
  );

  const listen = async () => {
    if (listening) return;
    setMicNote("");
    setHeard("");
    let mic: MediaStream;
    try {
      mic = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      setMicNote(t("noMic"));
      return;
    }
    stream.current = mic;
    setListening(true);
    let alive = true;
    const clip = () => {
      if (!alive) return;
      const parts: Blob[] = [];
      const recorder = new MediaRecorder(mic);
      recorder.ondataavailable = (event) => {
        if (event.data.size) parts.push(event.data);
      };
      recorder.onstop = async () => {
        const blob = new Blob(parts, {
          type: recorder.mimeType || "audio/webm",
        });
        if (blob.size > 1500) {
          setBusy(true);
          try {
            const form = new FormData();
            form.set("file", blob, "clip.webm");
            scene.forEach((asset) => form.append("asset", asset));
            const res = await fetch("/api/memory", {
              method: "POST",
              body: form,
            });
            const body = await res.json();
            if (res.ok && typeof body?.text === "string" && body.text.trim())
              setHeard((prev) =>
                (prev ? prev + " " : "") + body.text.trim(),
              );
          } catch {
            // keep the words already transcribed; the next clip may land
          }
          setBusy(false);
        }
        clip();
      };
      recorder.start();
      const timer = setTimeout(() => {
        if (recorder.state === "recording") recorder.stop();
      }, 5000);
      stopClip.current = () => {
        alive = false;
        clearTimeout(timer);
        if (recorder.state === "recording") recorder.stop();
      };
    };
    clip();
  };

  const stopListening = () => {
    stopClip.current?.();
    stopClip.current = null;
    stream.current?.getTracks().forEach((track) => track.stop());
    stream.current = null;
    setListening(false);
  };

  const play = () => {
    if (voice?.audio && audioRef.current) {
      audioRef.current.currentTime = 0;
      void audioRef.current.play();
      return;
    }
    void speak();
  };

  // A stored recording plays itself. Without one, Sarvam speaks the stored
  // text. The browser engine is only a fallback, and the card says which one
  // was used, because none of them is a real relative's voice in this build.
  const speak = async () => {
    if (!voice) return;
    try {
      const res = await fetch("/api/voice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: voice.original,
          language: voice.language,
        }),
      });
      if (res.ok) {
        const url = URL.createObjectURL(await res.blob());
        const audio = new Audio(url);
        audio.onended = () => URL.revokeObjectURL(url);
        await audio.play();
        setEngine("sarvam");
        return;
      }
    } catch {
      // fall through to the browser engine
    }
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(voice.original);
    utterance.lang = voice.language === "hi" ? "hi-IN" : "en-IN";
    utterance.rate = 0.92;
    window.speechSynthesis.speak(utterance);
    setEngine("browser");
  };

  if (compact && voice)
    return (
      <section className="voice-card compact" aria-live="polite">
        <div className="row">
          <b>{voice.speaker}</b>
          <small>
            {voice.relation} · {voice.when}
          </small>
        </div>
      </section>
    );

  return (
    <section className="voice-card" aria-live="polite">
      {voice ? (
        <>
          <div className="row">
            <b>{voice.speaker}</b>
            <small>
              {voice.relation} · {voice.when}
            </small>
            <button className="accent" onClick={play}>
              {voice.audio ? t("playAudio") : t("play")}
            </button>
            <button onClick={close} aria-label={t("close")}>
              ×
            </button>
          </div>
          <p className="original" lang={voice.language}>
            {voice.original}
          </p>
          {line && (
            <p className="translation">
              <small>{t("translation")}</small> {line}
            </p>
          )}
          {voice.audio && (
            <audio ref={audioRef} src={voice.audio} preload="none" />
          )}
          {/* Say which voice actually played. None of these is a relative. */}
          {(voice.audio || engine === "sarvam") && (
            <small>{t("demoNote")}</small>
          )}
          {!voice.audio && engine === "browser" && (
            <small>{t("voiceNote")}</small>
          )}
          <div className="listen">
            <button
              type="button"
              className={listening ? "accent" : ""}
              onPointerDown={(event) => {
                event.preventDefault();
                void listen();
              }}
              onPointerUp={stopListening}
              onPointerLeave={stopListening}
              onPointerCancel={stopListening}
            >
              <Mic size={16} />
              {listening ? t("listening") : t("holdToSpeak")}
            </button>
            <small>{busy ? t("transcribing") : t("bySarvam")}</small>
          </div>
          {heard && (
            <div className="row">
              <p className="original">{heard}</p>
              <button
                className="accent"
                onClick={() => {
                  remember(id, heard);
                  setHeard("");
                }}
              >
                {t("keepSaid")}
              </button>
            </div>
          )}
          {micNote && <small>{micNote}</small>}
        </>
      ) : (
        <div className="row">
          <p>{t("undescribed")}</p>
          <button onClick={close} aria-label={t("close")}>
            ×
          </button>
        </div>
      )}
    </section>
  );
}

function Editor({
  live,
  auth,
  lang,
  setLang,
}: Props & { lang: "hi" | "en"; setLang: (next: "hi" | "en") => void }) {
  const t = useTranslations();
  const locale = useLocale();
  const [storage, setStorage] = useState<"loading" | "ready" | "failed">(
    "loading",
  );
  useEffect(() => {
    if (auth) {
      setStorage("ready");
      return;
    }
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw)
        useHistory.setState({ steps: historySchema.parse(JSON.parse(raw)) });
      setStorage("ready");
    } catch {
      setStorage("failed");
    }
  }, [auth]);
  function commit(steps: Scene[]) {
    useHistory.setState({ steps });
    if (auth) return;
    try {
      if (steps.length === 1) localStorage.removeItem(storageKey);
      else localStorage.setItem(storageKey, JSON.stringify(steps));
      setStorage("ready");
    } catch {
      setStorage("failed");
    }
  }
  const { steps } = useHistory(),
    scene = steps.at(-1)!;

  const [extra, keep] = useState<VoiceMemory[]>([]),
    [sheet, openSheet] = useState(false),
    [draft, write] = useState(""),
    [person, pickPerson] = useState<string | null>(null),
    [playing, setPlaying] = useState<number | null>(null),
    [selected, pick] = useState<string | null>(null),
    [pending, show] = useState<Scene | null>(null),
    [text, edit] = useState(""),
    [msg, say] = useState(""),
    [busy, wait] = useState(false),
    [reset, center] = useState(0);
  const voices = [...demoVoices, ...extra];
  const roster = people(voices);
  const highlighted = person
    ? new Set(roster.find((entry) => entry.name === person)?.objectIds ?? [])
    : null;

  useEffect(() => {
    if (playing === null) return;
    const voice = voices[playing];
    if (!voice) {
      setPlaying(null);
      return;
    }
    pick(voice.objectId);
    const audio = voice.audio ? new Audio(voice.audio) : null;
    if (audio) void audio.play().catch(() => {});
    const timer = setTimeout(
      () => setPlaying((n) => (n === null ? null : n + 1)),
      6500,
    );
    return () => {
      clearTimeout(timer);
      audio?.pause();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing]);
  function remember(objectId: string, text: string) {
    keep([
      ...extra,
      {
        objectId,
        speaker: "You",
        relation: "this browser",
        language: locale === "hi" ? "hi" : "en",
        original: text,
        translation: "",
        when: new Date().toISOString().slice(0, 10),
        seconds: 0,
        kind: "browser",
      },
    ]);
    pick(objectId);
  }

  function saveMemory() {
    const text = draft.trim();
    if (!text) return;
    const shown = pending ?? scene;
    const known = describedIds(shown, voices);
    const target =
      selected ?? objectIds(shown).find((object) => !known.has(object.id))?.id;
    if (!target) return;
    remember(target, text);
    write("");
    openSheet(false);
  }

  function change(s: string) {
    edit(s);
    say("");
  }
  async function submit(file?: File, translate = false) {
    const data = new FormData();
    data.set("text", text);
    scene.forEach((a) => data.append("asset", a));
    if (file) data.set("file", file);
    if (translate) {
      data.set("translate", "yes");
      data.set("target", /[\u0900-\u097f]/.test(text) ? "en" : "hi");
    }
    wait(true);
    say("");
    try {
      const res = await fetch("/api/memory", { method: "POST", body: data });
      const body = await res.json();
      if (!res.ok) return say(body.error);
      if (file) return change(body.text);
      if (translate) return say(body.caption);
      const next = propose(scene, body.actions);
      if (next.length === scene.length) return say(t("empty"));
      show(next);
    } catch {
      say("Could not connect. Try again.");
    } finally {
      wait(false);
    }
  }
  if (storage === "loading") return null;
  return (
    <>
      <header>
        <strong>
          <Sun size={26} />
          kissa
        </strong>
        <div className="room-head">
          <h1>{t("room")}</h1>
          <p>
            {t("remembered")} {roster.length} ·{" "}
            {objectIds(pending ?? scene).filter(
              (object) => !describedIds(pending ?? scene, voices).has(object.id),
            ).length}{" "}
            {t("notYet")}
          </p>
        </div>
        <Badge tone="success" dot>
          {live ? "Sarvam" : t("local")}
        </Badge>
        <select
          aria-label="Language"
          value={lang}
          onChange={(event) => setLang(event.target.value as "hi" | "en")}
        >
          <option value="en">English</option>
          <option value="hi">हिन्दी</option>
        </select>
        {auth && <Login />}
      </header>
      <div className="world">
        <World
          items={pending ?? scene}
          reset={reset}
          described={describedIds(pending ?? scene, voices)}
          selected={selected}
          onSelect={pick}
          highlight={highlighted}
          ghostLabel={t("notYet")}
          focus={playing === null ? null : (voices[playing]?.objectId ?? null)}
        />
      </div>
      {selected && (
        <VoiceCard
          id={selected}
          t={t}
          close={() => pick(null)}
          voices={voices}
          scene={scene}
          remember={remember}
          compact={playing !== null}
        />
      )}

      <nav className="people" aria-label={t("peopleTitle")}>
        {roster.map((entry) => (
          <button
            key={entry.name}
            className={person === entry.name ? "on" : ""}
            aria-pressed={person === entry.name}
            onClick={() => pickPerson(person === entry.name ? null : entry.name)}
          >
            <b>{entry.name}</b>
            <small>{entry.relation}</small>
            <em>
              {entry.language === "hi" ? "हिन्दी" : "English"} ·{" "}
              {entry.objectIds.length}
            </em>
          </button>
        ))}
      </nav>
      <aside>
        <button
          title={t("playRoom")}
          aria-pressed={playing !== null}
          className={playing !== null ? "on" : ""}
          onClick={() => setPlaying(playing === null ? 0 : null)}
        >
          <Play size={19} />
        </button>
        <button title="Reset view" onClick={() => center(reset + 1)}>
          <RotateCcw size={19} />
        </button>
        <button
          title={t("undo")}
          disabled={steps.length === 1 || !!pending || busy}
          onClick={() => commit(steps.slice(0, -1))}
        >
          <Undo2 size={19} />
        </button>
      </aside>
      <section className="t-panel-slide" key={pending ? "review" : "describe"}>
        {pending ? (
          <div className="row">
            <b>
              {t("preview")} · {describeChanges(scene, pending, locale)}
            </b>
            <button onClick={() => show(null)}>{t("cancel")}</button>
            <button
              className="accent"
              onClick={() => {
                commit([...steps, pending]);
                show(null);
                change("");
              }}
            >
              {t("keep")}
            </button>
          </div>
        ) : (
          <>
            <button className="accent add-memory" onClick={() => openSheet(true)}>
              {t("addMemory")}
            </button>
            <p role="status">{busy ? "…" : msg}</p>
            {!auth &&
              !msg &&
              !busy &&
              (storage === "failed" || scene.length > 0) && (
                <div className="save-status" role="status">
                  {t(storage === "failed" ? "failed" : "saved")}
                </div>
              )}
            <nav>
              {[
                "Ek bada aangan tha",
                "तीन दीवारें",
                "Neem + two charpais",
                "Radio",
              ].map((s) => (
                <button disabled={busy} key={s} onClick={() => change(s)}>
                  {s}
                </button>
              ))}
            </nav>
            <form
              className="row"
              onSubmit={(e) => {
                e.preventDefault();
                submit();
              }}
            >
              {live && (
                <>
                  <label title="Send a clip under 30 seconds to Saaras">
                    <AudioLines />
                    <input
                      className="sr-only"
                      type="file"
                      accept="audio/*"
                      disabled={busy}
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) submit(f);
                        e.target.value = "";
                      }}
                    />
                  </label>
                  <button
                    type="button"
                    title="Translate Hindi / English"
                    disabled={!text || busy}
                    onClick={() => submit(undefined, true)}
                  >
                    <Languages />
                  </button>
                </>
              )}
              <input
                aria-label={t("hint")}
                disabled={busy}
                maxLength={500}
                placeholder={t("hint")}
                value={text}
                onChange={(e) => change(e.target.value)}
              />
              <button
                className="accent"
                disabled={!text.trim() || busy}
                aria-label={t("preview")}
              >
                <ArrowUp />
              </button>
            </form>
            {live && (
              <small>
                Text and selected audio go to Sarvam. Clips under 30 seconds
                only.
              </small>
            )}
          </>
        )}
      </section>
      {sheet && (
        <section className="sheet" role="dialog" aria-label={t("addMemory")}>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              saveMemory();
            }}
          >
            <p>
              {t("memoryFor")} · {selected ?? t("notYet")}
            </p>
            <input
              autoFocus
              aria-label={t("describe")}
              value={draft}
              onChange={(event) => write(event.target.value)}
              placeholder={t("describe")}
            />
            <div className="row">
              <button type="button" onClick={() => openSheet(false)}>
                {t("close")}
              </button>
              <button className="accent" disabled={!draft.trim()}>
                {t("save")}
              </button>
            </div>
          </form>
          <small>{t("saved_local")}</small>
        </section>
      )}
    </>
  );
}
