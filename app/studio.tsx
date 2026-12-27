"use client";
import "../components/ui/studioTheme.css";
import { MemoryTools } from "../components/studio/MemoryTools";
import { Wordmark } from "../components/ui/Wordmark";
import {
  defaultHome,
  describeHome,
  homeSchema,
  type Home,
} from "../lib/placement/home";
import {
  StoryLanguage,
  Options,
  useStoryLanguage,
  commandText,
  translate as captionText,
} from "../components/studio/StoryLanguage";
import { type Language, names, languageSchema } from "../lib/languages";
import indic from "../messages/studio/indic.json";
import { useApp } from "../components/i18n/AppProviders";
import { Badge } from "./Badge";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { catalogue, describeChanges } from "../lib/catalogue";
import { NextIntlClientProvider, useLocale, useTranslations } from "next-intl";
import ObjectPicker, { objectLabel } from "../components/studio/ObjectPicker";
import { RoomLanguage } from "../components/studio/RoomLanguage";
import { Voice } from "../components/studio/walk/Voice";
import { BrowserDictation } from "../components/studio/BrowserDictation";
import type { SelectionHandler } from "../lib/contracts/scene";
import { isMarker, makeMarker, markerPosition, suggestedName, type DemoItem } from "../lib/placement/markers";
import { MarkerDialog } from "../components/studio/MarkerDialog";
import {
  appendStep,
  assetNames,
  bedCommand,
  nudge,
  loadDemo,
  loadNotes,
  place,
  placeWithMarkers,
  saveDemo,
  saveNotes,
} from "../lib/placement/demo";
import { momentLabel, moments } from "../lib/placement/moments";
import { askRoom, type Answer } from "../lib/placement/answer";
import {
  Play,
  Pause,
  PenLine,
  House,
  Trees,
  Building2,
  PanelsTopLeft,
  RotateCcw,
  Undo2,
  ArrowUp,
  Languages,
  AudioLines,
  Mic,
} from "lucide-react";
import { assets, maxObjects, propose, schema } from "../lib/scene";
const Walk = dynamic(() => import("../components/studio/walk/Walk"), {
  ssr: false,
});
import {
  demoRoom,
  demoVoices,
  people,
  voiceFor,
  type VoiceMemory,
} from "../lib/voices";

const VoiceWorld = dynamic(() => import("../components/scene/VoiceWorld"), {
  ssr: false,
});
const World = dynamic(() => import("./world"), { ssr: false });
const Login = dynamic(() => import("./login"), { ssr: false });
const messages = {
  en: {
    inspect: "View up close",
    addProps: "Add objects",
    furnished: "Furnished courtyard",
    objects: "Objects",
    select: "Select an object",
    clear: "Clear selection",
    move: "Move",
    position: "Position",
    metre: "m",
    left: "Move left 25 cm",
    right: "Move right 25 cm",
    back: "Move back 25 cm",
    forward: "Move forward 25 cm",
    title: "Which place would you like to remember?",
    hint: "Describe a place or add a detail…",
    keep: "Keep changes",
    cancel: "Discard",
    empty:
      "Try a courtyard, three walls, a neem tree, two charpais or a radio.",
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
    demoNote:
      "Sarvam voice, generated for this demo. Not a recording of a real relative.",
    close: "Close",
    room: "Your courtyard",
    sampleRoom: "Sample courtyard",
    exitSample: "Exit sample",
    sampleNote: "Fictional stories · demo voices",
    prompts: "Examples",
    sampleDraft: "Sample only. Your edits here disappear when you exit.",
    roomMemory: "Courtyard",
    of: "of",
    addMemory: "Add a memory",
    describe: "Describe a detail",
    skip: "Next",
    playRoom: "Play the room",
    stop: "Stop",
    notYet: "not yet remembered",
    peopleTitle: "Who remembers this room",
    save: "Save memory",
    saved_local: "Available in this tab until you reload.",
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
    inspect: "पास से देखें",
    addProps: "वस्तुएँ जोड़ें",
    furnished: "सजा हुआ आँगन",
    objects: "वस्तुएँ",
    select: "वस्तु चुनें",
    clear: "चयन हटाएँ",
    move: "खिसकाएँ",
    position: "स्थान",
    metre: "मी",
    left: "25 सेमी बाएँ",
    right: "25 सेमी दाएँ",
    back: "25 सेमी पीछे",
    forward: "25 सेमी आगे",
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
    undescribed: "इस पर अभी किसी ने कुछ नहीं कहा। जैसे ही कोई बोलेगा, यह भर जाएगा।",
    voiceNote: "इस ब्राउज़र की आवाज़, Sarvam की नहीं।",
    demoNote: "Sarvam से बनी डेमो आवाज़। यह किसी अपने की असली रिकॉर्डिंग नहीं है।",
    close: "बंद करें",
    room: "आपका आँगन",
    sampleRoom: "उदाहरण का आँगन",
    exitSample: "उदाहरण बंद करें",
    sampleNote: "काल्पनिक कहानियाँ · डेमो आवाज़ें",
    prompts: "उदाहरण",
    sampleDraft: "उदाहरण बंद करने पर यहाँ किए गए बदलाव मिट जाएँगे।",
    roomMemory: "आँगन",
    of: "में से",
    addMemory: "याद जोड़ें",
    describe: "कोई ब्यौरा लिखें",
    skip: "आगे",
    playRoom: "पूरा कमरा सुनें",
    stop: "रोकें",
    notYet: "अभी याद नहीं",
    peopleTitle: "यह कमरा किसे याद है",
    save: "याद रखें",
    saved_local: "यह याद सिर्फ़ इस टैब में पेज फिर से लोड होने तक रहेगी।",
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
type Props = { live: boolean; auth: boolean };
export default function Studio(props: Props) {
  const { api, user, lang: interfaceLanguage, setLang: setInterface } = useApp();
  // Keep a pending session distinct from a confirmed signed-out visitor.
  const account = user && user.id;
  const [promptLanguage, readPrompts] = useState<Language>();
  const [lang, set] = useState<Language>("en");
  const [output, read] = useState<Language | null>(null);
  const [auto, detect] = useState(true);
  const [locked, lock] = useState(false);
  useEffect(() => {
    let active = true;
    readPrompts(undefined);
    set("en");
    detect(true);
    read(null);
    if (account) {
      api.client.getProfile().then((profile) => {
        if (!active || !profile) return;
        set(profile.preferences.speech);
        detect(api.choices().auto);
        read(profile.preferences.captions);
        readPrompts(profile.preferences.prompt);
      }).catch(() => {});
    } else if (account === null) {
      try {
        const stored = languageSchema.safeParse(localStorage.getItem("kissa:language"));
        const captions = languageSchema.safeParse(localStorage.getItem("kissa:captions"));
        if (stored.success) {
          set(stored.data);
          detect(false);
        }
        if (captions.success) read(captions.data);
      } catch { /* Device storage is optional. */ }
    }
    return () => { active = false; };
  }, [api, account]);
  const target = output ?? (lang === "en" ? "hi" : "en");
  const ui = interfaceLanguage;
  const strings = ui === "hi" || ui === "en"
    ? messages[ui]
    : { ...messages.en, ...indic[ui], room: indic[ui].title };
  return (
    <NextIntlClientProvider
      locale={ui}
      messages={strings}
      timeZone="Asia/Kolkata"
    >
      <StoryLanguage.Provider
        value={{ lang, ui, target, auto, prompt: promptLanguage }}
      >
        <main className="kissa-studio" lang={ui}>
          <Editor
            key={user?.id ?? "visitor"}
            {...props}
            langChange={setInterface}
            locked={locked}
            autoCaption={output === null}
            onCaption={(value) => {
              read(value);
              if (user) return;
              try {
                localStorage.setItem("kissa:captions", value);
              } catch {}
            }}
            lock={lock}
          />
        </main>
      </StoryLanguage.Provider>
    </NextIntlClientProvider>
  );
}
// The name a person reads for whichever engine answered a command. The key
// comes from the route, so a fixture answer can never be labelled as Sarvam.
const ENGINE: Record<string, string> = {
  "105b": "Sarvam 105B",
  prism: "Sarvam Prism",
  parser: "Local parser",
  saaras: "Saaras v4",
  browser: "Browser dictation",
  translate: "Sarvam Translate",
};

function engineLabel(key: unknown) {
  return typeof key === "string" && Object.hasOwn(ENGINE, key) ? ENGINE[key] : "";
}

function voiceKey(id: string) {
  return id.replace(/^bed-/, "charpai-");
}
function sceneKey(id: string) {
  return id.replace(/^charpai-/, "bed-");
}
function VoiceCard({
  addMemory,
  id,
  t,
  close,
  voices,
  live,
  active,
  scene,
  remember,
  pause,
  compact,
  advance,
}: {
  addMemory: () => void;
  advance: () => void;
  compact: boolean;
  scene: ReturnType<typeof assetNames>;
  pause: () => void;
  remember: (id: string, text: string, language?: Language) => void;
  live: boolean;
  active?: VoiceMemory;
  id: string;
  t: (key: string) => string;
  close: () => void;
  voices: VoiceMemory[];
}) {
  const voice = active ?? voiceFor(id, [...voices].reverse());
  const { target, lang, auto } = useStoryLanguage();
  const to =
    voice?.language === target ? (target === "hi" ? "en" : "hi") : target;
  const defaultTarget = voice?.language === "hi" ? "en" : "hi";
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [line, setLine] = useState("");
  useEffect(() => {
    setLine("");
    if (!voice || !live || (voice.translation && to === defaultTarget)) return;
    const controller = new AbortController();
    captionText(voice.original, voice.language, to, true, controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) setLine(result);
      })
      .catch(() => {});
    return () => controller.abort();
  }, [voice, live, to, defaultTarget]);
  const sound = useRef<HTMLAudioElement | null>(null);
  const request = useRef<AbortController | null>(null);
  function stop() {
    request.current?.abort();
    if (sound.current) {
      sound.current.pause();
      URL.revokeObjectURL(sound.current.src);
      sound.current = null;
    }
    window.speechSynthesis?.cancel();
  }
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
  const pressed = useRef(false);
  const disposed = useRef(false);
  const transcriptLanguage = useRef<Language | undefined>(undefined);
  const stream = useRef<MediaStream | null>(null);
  const stopClip = useRef<(() => void) | null>(null);

  useEffect(() => {
    disposed.current = false;
    return () => {
      disposed.current = true;
      pressed.current = false;
      stopClip.current?.();
      stream.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  const listen = async () => {
    if (!live || pressed.current || busy) return;
    pressed.current = true;
    pause();
    stop();
    audioRef.current?.pause();
    transcriptLanguage.current = undefined;
    setMicNote("");
    setHeard("");
    let mic: MediaStream;
    try {
      mic = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      pressed.current = false;
      setMicNote(t("noMic"));
      return;
    }
    if (!pressed.current || disposed.current) {
      mic.getTracks().forEach((track) => track.stop());
      return;
    }
    stream.current = mic;
    setListening(true);
    let alive = true;
    const clip = () => {
      if (!alive) return;
      const parts: Blob[] = [];
      let recorder: MediaRecorder;
      try {
        recorder = new MediaRecorder(mic);
      } catch {
        stopListening();
        setMicNote(t("noMic"));
        return;
      }
      recorder.ondataavailable = (event) => {
        if (event.data.size) parts.push(event.data);
      };
      recorder.onstop = async () => {
        if (disposed.current) return;
        const blob = new Blob(parts, {
          type: recorder.mimeType || "audio/webm",
        });
        if (blob.size > 1500) {
          setBusy(true);
          try {
            const form = new FormData();
            form.set("file", blob, "clip.webm");
            if (!auto) form.set("source", lang);
            scene.forEach((asset) => form.append("asset", asset));
            const res = await fetch("/api/memory", {
              method: "POST",
              body: form,
            });
            const body = await res.json();
            if (disposed.current) return;
            if (body.language) transcriptLanguage.current = body.language;
            if (res.ok && typeof body?.text === "string" && body.text.trim())
              setHeard((prev) =>
                ((prev ? prev + " " : "") + body.text.trim()).slice(0, 500),
              );
            else setMicNote("Transcription unavailable. Try again.");
          } catch {
            setMicNote("Transcription unavailable. Try again.");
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
    pressed.current = false;
    stopClip.current?.();
    stopClip.current = null;
    stream.current?.getTracks().forEach((track) => track.stop());
    stream.current = null;
    setListening(false);
  };

  const [silent, showText] = useState(false);
  const play = () => {
    showText(false);
    if (voice?.audio && audioRef.current) {
      audioRef.current.currentTime = 0;
      void audioRef.current.play().catch(() => showText(true));
      return;
    }
    void speak();
  };

  // A stored recording plays itself. Without one, Sarvam speaks the stored
  // text. The browser engine is only a fallback, and the card says which one
  // was used, because none of them is a real relative's voice in this build.
  const speak = async () => {
    if (!voice) return;
    stop();
    const controller = new AbortController();
    request.current = controller;
    if (live && (voice.language === "hi" || voice.language === "en"))
      try {
        const res = await fetch("/api/voice", {
          signal: controller.signal,
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            text: voice.original,
            language: voice.language,
          }),
        });
        if (res.ok) {
          const blob = await res.blob();
          if (controller.signal.aborted) return;
          const url = URL.createObjectURL(blob);
          const audio = new Audio(url);
          sound.current = audio;
          audio.onended = () => {
            URL.revokeObjectURL(url);
            if (compact && !controller.signal.aborted) advance();
          };
          audio.onerror = () => { if (!controller.signal.aborted) showText(true); };
          await audio.play();
          setEngine("sarvam");
          return;
        }
      } catch {
        // fall through to the browser engine
      }
    if (
      controller.signal.aborted ||
      typeof window === "undefined" ||
      !window.speechSynthesis || !window.SpeechSynthesisUtterance
    ) {
      if (!controller.signal.aborted) showText(true);
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(voice.original);
    utterance.lang = voice.language + "-IN";
    utterance.rate = 0.92;
    utterance.onend = () => { if (compact && !controller.signal.aborted) advance(); };
    utterance.onerror = () => { if (!controller.signal.aborted) showText(true); };
    try {
      window.speechSynthesis.speak(utterance);
      setEngine("browser");
    } catch {
      showText(true);
    }
  };

  // Keep the microphone mounted when holding Speak pauses narration.
  // Only the playback lifecycle restarts between stories on the same object.
  useEffect(() => {
    if (active) play();
    const audio = audioRef.current;
    return () => {
      audio?.pause();
      stop();
    };
  }, [active]);

  const caption = line || voice?.translation;
  return (
    <section className={compact ? "voice-card compact" : "voice-card"} aria-live="polite">
      {voice?.audio && (
        <audio ref={audioRef} src={voice.audio} preload="none"
          onEnded={compact ? advance : undefined} onError={() => showText(true)} />
      )}
      {compact && voice ? (
        <>
          <div className="row">
            <b>{voice.speaker}</b>
            <small>{voice.relation} · {voice.when}</small>
            <button onClick={advance}>{t("skip")}</button>
          </div>
          {(silent || !voice.audio) && <p className="original" dir="auto" lang={voice.language}>{voice.original}</p>}
        </>
      ) : voice ? (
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
          <p className="original" dir="auto" lang={voice.language}>
            {voice.original}
          </p>
          {caption && (
            <p className="translation">
              <small>{names[line ? to : defaultTarget][1]}</small>{" "}
              <span dir="auto">{caption}</span>
            </p>
          )}
          {/* Say which voice actually played. None of these is a relative. */}
          {(voice.audio || engine === "sarvam") && (
            <small>{t("demoNote")}</small>
          )}
          {!voice.audio && engine === "browser" && (
            <small>{t("voiceNote")}</small>
          )}
        </>
      ) : (
        <div className="row">
          <p>{t("undescribed")}</p>
          <button onClick={close} aria-label={t("close")}>
            ×
          </button>
        </div>
      )}
      {!compact && !listening && !busy && (
        <button className="card-add-memory" onClick={addMemory}>
          <PenLine size={16} /> {t("addMemory")}
        </button>
      )}
      {live && (
        <>
          {" "}
          <div className="listen">
            <button
              type="button"
              className={listening ? "accent" : ""}
              disabled={busy && !listening}
              onBlur={stopListening}
              onKeyDown={(e) => {
                if ([" ", "Enter"].includes(e.key)) {
                  e.preventDefault();
                  if (!e.repeat) void listen();
                }
              }}
              onKeyUp={(e) => {
                if ([" ", "Enter"].includes(e.key)) stopListening();
              }}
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
                disabled={listening || busy}
                className="accent"
                onClick={() => {
                  remember(id, heard, transcriptLanguage.current);
                  setHeard("");
                }}
              >
                {t("keepSaid")}
              </button>
            </div>
          )}
          {micNote && <small>{micNote}</small>}
        </>
      )}
    </section>
  );
}

function Editor({
  live,
  auth,
  langChange,
  locked,
  autoCaption,
  onCaption,
  lock,
}: Props & {
  langChange: (next: Language) => void;
  locked: boolean;
  autoCaption: boolean;
  onCaption: (code: Language) => void;
  lock: (value: boolean) => void;
}) {
  const { lang, target, auto, copy, sample, ui, promptSample } = useStoryLanguage();
  const exampleLanguage = auto ? ui : lang;
  const [normalized, setNormalized] = useState("");
  const [detected, heard] = useState<Language>();

  const t = useTranslations();
  const locale = useLocale();
  const [storage, setStorage] = useState<"loading" | "ready" | "failed">(
    "loading",
  );
  const [plans, changePlans] = useState<Home[]>([defaultHome]);
  const [tour, tourMode] = useState<{
    setting: Home["setting"];
    draft: Home | null;
  } | null>(null);
  const [temporary, temp] = useState(false);
  const plan = plans.at(-1)!;
  useEffect(() => {
    try {
      const raw = localStorage.getItem("kissa:house:v1");
      if (raw)
        changePlans(homeSchema.array().min(1).max(12).parse(JSON.parse(raw)));
    } catch {
      temp(true);
    }
  }, []);
  function storePlans(next: Home[]) {
    const recent = next.slice(-12);
    changePlans(recent);
    tourMode({ setting: recent.at(-1)!.setting, draft: null });
    try {
      localStorage.setItem("kissa:house:v1", JSON.stringify(recent));
      temp(false);
    } catch {
      temp(true);
    }
  }
  const [steps, setSteps] = useState<DemoItem[][]>([[]]);
  const [voiceMode, showVoices] = useState(false);
  const [focusId, focus] = useState<string | null>(null);
  const [selectedObjectId, onSelect] = useState<string | null>(null);
  const [choosing, ask] = useState(false);
  const [recording, setRecording] = useState(false);
  const [pending, setPending] = useState<DemoItem[] | null>(null);
  const [naming, setNaming] = useState<string | null>(null);
  const [offerMarker, setOfferMarker] = useState(false);
  // The sentence behind each step, kept beside the history rather than in it.
  const [notes, setNotes] = useState<string[]>([]);
  const [scrub, setScrub] = useState<number | null>(null);
  const scene = steps.at(-1)!;
  const newMarker = pending?.filter(isMarker).find((item) => !scene.some((o) => o.id === item.id));
  const markerAction = locale === "hi" ? "नाम वाला निशान" : "Named marker";
  const moving = !!pending && pending.length === scene.length;
  // The example is temporary. A matching object name never imports a story.
  const [exampleOpen, setExample] = useState(false);
  const [promptsOpen, setPromptsOpen] = useState(false);
  const welcome = !scene.length && !pending;
  const sampling = welcome && exampleOpen;
  const visible = sampling
    ? place(demoRoom)
    : scrub !== null
      ? steps[scrub]
      : (pending ?? scene);
  // What the room remembers: each step that changed it, and the words behind it.
  const remembered = moments(steps, notes);
  // The voice fixtures use charpai-N. The room client and demo cache use bed-N.
  const voiceId = selectedObjectId?.replace(/^bed-/, "charpai-") ?? null;
  const voiceView = !focusId && !pending && (welcome || voiceMode);
  const [extra, keep] = useState<VoiceMemory[]>([]),
    [sheet, openSheet] = useState(false),
    [person, pickPerson] = useState<string | null>(null),
    [playing, setPlaying] = useState<number | null>(null);

  // Ask the room: an answer only ever comes from a memory a person recorded.
  const [askOpen, setAskOpen] = useState(false);
  const [wholeRoom, setWholeRoom] = useState(false);
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState<{ q: string; found: Answer | null } | null>(
    null,
  );
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [sampleEdits, setSampleEdits] = useState<VoiceMemory[]>([]);
  const voices = (sampling ? [...demoVoices, ...sampleEdits] : extra).filter(
    (v) =>
      v.objectId === "courtyard" ||
      visible.some((o) => voiceKey(o.id) === v.objectId),
  );
  const known = new Set(voices.map((voice) => voice.objectId));
  const available = visible.map((o) => ({ id: voiceKey(o.id) }));
  const memoryTarget =
    voiceId ??
    available.find((o) => !known.has(o.id))?.id ??
    available[0]?.id ??
    "courtyard";
  const draftKey = (sampling ? "sample:" : "personal:") + memoryTarget;
  const draft = drafts[draftKey] ?? "";
  function write(text: string) {
    setDrafts((previous) => ({ ...previous, [draftKey]: text }));
  }
  const targetItem = visible.find((o) => voiceKey(o.id) === memoryTarget);
  const roster = people(voices);
  const highlighted = person
    ? new Set(roster.find((entry) => entry.name === person)?.objectIds ?? [])
    : null;

  const selected = visible.find((o) => o.id === selectedObjectId);
  const beds = scene.filter((o) => o.asset === "charpai");
  function toggleExample(open: boolean) {
    setOfferMarker(false);
    setAskOpen(false);
    setQuestion("");
    setAnswer(null);
    setWholeRoom(false);
    setEngine("");
    setPlaying(null);
    onSelect(null);
    pickPerson(null);
    setSampleEdits([]);
    setExample(open);
    openSheet(false);
    if (!open) setDrafts((all) =>
      Object.fromEntries(Object.entries(all).filter(([key]) => !key.startsWith("sample:"))),
    );
  }
  function chooseBed(id: string, command = normalized || text) {
    ask(false);
    focus(null);
    onSelect(id);
    const direction = bedCommand(command)?.direction;
    if (!direction) {
      say(
        locale === "hi"
          ? "तीर से दिशा चुनें।"
          : "Use the arrows to choose a direction.",
      );
      return;
    }
    const next = nudge(scene, id, direction);
    if (next) {
      show(next);
      say("");
    } else
      say(
        locale === "hi"
          ? "उस ओर जगह नहीं है।"
          : "There isn’t room in that direction.",
      );
  }
  const select: SelectionHandler = (id) => {
    setPlaying(null);
    if (choosing && id && beds.some((o) => o.id === id)) return chooseBed(id);
    if (!pending) {
      onSelect(id);
      if (id !== selectedObjectId) focus(null);
    }
  };
  useEffect(() => {
    if (auth) {
      setStorage("ready");
      return;
    }
    try {
      setSteps(loadDemo(localStorage));
      setNotes(loadNotes(localStorage));
      setStorage("ready");
    } catch {
      setStorage("failed");
    }
  }, [auth]);
  // A step keeps the sentence that made it, so the history can quote the
  // person instead of only listing furniture.
  function withNote(length: number, note?: string) {
    // Notes stay one per step, even for a history loaded before they existed.
    const kept = notes.slice(0, steps.length);
    while (kept.length < steps.length) kept.push("");
    if (length === steps.length + 1) kept.push(note ?? "");
    else if (length < steps.length) kept.length = length;
    return kept;
  }
  function commit(next: DemoItem[][], note?: string) {
    setOfferMarker(false);
    setSteps(next);
    setScrub(null);
    if (!next.at(-1)!.some((o) => o.id === focusId)) focus(null);
    if (!next.at(-1)!.some((o) => o.id === selectedObjectId)) onSelect(null);
    const kept = withNote(next.length, note);
    if (kept !== notes) setNotes(kept);
    if (auth) return;
    try {
      saveDemo(localStorage, next);
      saveNotes(localStorage, kept);
      setStorage("ready");
    } catch {
      setStorage("failed");
    }
  }
  const [text, edit] = useState(""),
    [msg, say] = useState(""),
    [busy, wait] = useState(false),
    [reset, center] = useState(0);
  const [engine, setEngine] = useState("");
  // Only the response that created this preview can supply its attribution.
  function show(next: DemoItem[] | null, source?: string) {
    setOfferMarker(false);
    setPending(next);
    setEngine(engineLabel(source));
  }
  useEffect(() => {
    lock(recording || busy);
    return () => lock(false);
  }, [recording, busy, lock]);
  useEffect(() => {
    say("");
    setEngine("");
    ask(false);
    setNormalized("");
  }, [lang, target]);
  useEffect(() => {
    heard(undefined);
  }, [lang]);
  // Stop narration on navigation, manual selection, or any new preview.
  useEffect(() => {
    if (tour || pending || !voiceView) {
      setPlaying(null);
      openSheet(false);
    }
  }, [tour, pending, voiceView]);
  // The room answers the keyboard too: space starts and stops the narration,
  // escape closes what is open, innermost first. Anything typed in a field is
  // left alone, so a memory can still contain a space.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing =
        !!target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);
      if (typing || event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.key === "Escape") {
        if (sheet) {
          openSheet(false);
        } else if (playing !== null) {
          setPlaying(null);
        } else if (selectedObjectId) {
          onSelect(null);
        } else if (focusId) {
          focus(null);
        } else {
          return;
        }
        event.preventDefault();
        return;
      }
      if (
        event.code === "Space" &&
        !event.defaultPrevented &&
        !sheet &&
        voiceView &&
        voices.length > 0 &&
        !target?.closest("button, a, summary") &&
        !pending &&
        !tour
      ) {
        event.preventDefault();
        setPlaying(playing === null ? 0 : null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [
    sheet,
    playing,
    selectedObjectId,
    focusId,
    voiceView,
    pending,
    tour,
    voices.length,
  ]);
  useEffect(() => {
    if (playing === null) return;
    const voice = voices[playing];
    if (!voice) {
      onSelect(null);
      setPlaying(null);
      return;
    }
    onSelect(sceneKey(voice.objectId));
  }, [playing]);
  function remember(target: string, text: string, language?: Language) {
    const add = sampling ? setSampleEdits : keep;
    add((previous) => [
      ...previous,
      {
        objectId: target,
        speaker: "You",
        relation: "this browser",
        language:
          language ?? (auto && /[\u0900-\u097f]/.test(text) ? "hi" : lang),
        original: text,
        translation: "",
        when: new Date().toISOString().slice(0, 10),
        seconds: 0,
        kind: "browser",
      },
    ]);
    onSelect(sceneKey(target));
  }
  function saveMemory() {
    if (!draft.trim() || !memoryTarget) return;
    remember(memoryTarget, draft.trim());
    write("");
    openSheet(false);
  }

  function change(s: string, language?: Language, engine?: string) {
    setOfferMarker(false);
    setEngine(engineLabel(engine));
    heard(language);
    setNormalized("");
    ask(false);
    edit(s);
    say("");
  }
  const source = auto
    ? (detected ?? (lang === "en" && /[\u0900-\u097f]/.test(text) ? "hi" : lang))
    : lang;
  const captionTarget = auto && autoCaption && source === "hi" ? "en" : target;
  async function submit(file?: File, translate = false) {
    if (busy || recording) return;
    setOfferMarker(false);
    setEngine("");
    ask(false);
    let command = text;
    if (translate) {
      wait(true);
      try {
        say(await captionText(text, source, captionTarget, live, undefined,
          (key) => setEngine(engineLabel(key))));
      } catch (e) {
        say(e instanceof Error ? e.message : "Try again.");
      } finally {
        wait(false);
      }
      return;
    }
    if (!file) {
      wait(true);
      try {
        command = await commandText(text, source, live);
      } catch {
        say(
          live
            ? "Translation failed. Please retry."
            : "Try a language sample in the offline demo.",
        );
        return;
      } finally {
        wait(false);
      }
      setNormalized(command);
      if (bedCommand(command)) {
        if (!beds.length)
          return say(
            locale === "hi" ? "पहले चारपाई जोड़ें।" : "Add a charpai first.",
          );
        if (beds.length === 1) return chooseBed(beds[0].id, command);
        focus(null);
        showVoices(false);
        onSelect(null);
        ask(true);
        say("");
        return;
      }
      const draft = describeHome(command, plan);
      if (
        draft &&
        /city|town|sheher|shahar|शहर|village|gaon|gaav|गाँव|गांव|house|home|kitchen|bedroom|living|sitting|baithak|rasoi|घर|रसोई|शयन|बैठक|stor(?:ey|y|ies)|floors?|upstairs|upper level|on top|ऊपर|मंज़?िल/i.test(
          command,
        )
      ) {
        tourMode({ setting: plan.setting, draft });
        return;
      }
    }
    const data = new FormData();
    data.set("text", command);
    if (!auto) data.set("source", lang);
    assetNames(scene).forEach((asset) => data.append("asset", asset));
    if (file) data.set("file", file);

    wait(true);
    say("");
    try {
      const res = await fetch("/api/memory", { method: "POST", body: data });
      const body = await res.json();
      if (!res.ok) return say(body.error);
      if (file) return change(body.text, body.language, body.engine);
      setEngine(engineLabel(body.engine));
      if (body.clarification === "absence")
        return say(
          lang === "hi"
            ? "कुछ नहीं जोड़ा गया। जो वहाँ था, उसका वर्णन करें।"
            : "Nothing added. Describe just the things that were there.",
        );
      const result = schema.safeParse(body.actions);
      if (!result.success) {
        setEngine("");
        return say(locale === "hi" ? "आँगन नहीं बदला। फिर कोशिश करें।" : "Invalid response. Your courtyard is unchanged.");
      }
      const previous = assetNames(scene);
      const next = propose(previous, result.data);
      if (next.length === previous.length) {
        if (markerPosition(scene) && !/\b(no|not|without|never|remove|delete|undo|move|nahi|don't)\b|नहीं|नही|हटाओ|मत /iu.test(command)) {
          setOfferMarker(true);
          return say(locale === "hi" ? "कुछ नहीं बदला। कोई चीज़ छूट गई?" : "Nothing changed. Missing an object?");
        }
        return say(t("empty"));
      }
      focus(null);
      show(placeWithMarkers(next, scene), body.engine);
    } catch {
      setEngine("");
      say("Could not connect. Try again.");
    } finally {
      wait(false);
    }
  }
  if (storage === "loading")
    return (
      <div className="studio-wait" role="status">
        <Wordmark />
      </div>
    );
  if (tour)
    return (
      <Walk
        scene={scene}
        hi={locale === "hi"}
        live={live}
        home={{ ...plan, setting: tour.setting }}
        initialDraft={tour.draft}
        commit={(next) => storePlans([...plans, next])}
        temporary={temporary}
        undo={() => storePlans(plans.slice(0, -1))}
        canUndo={plans.length > 1}
        exit={() => tourMode(null)}
      />
    );
  return (
    <>
      <header className="studio-header">
        <strong>
          <a href="/" aria-label="Kissa">
            <Wordmark />
          </a>
        </strong>
        <div className="room-head">
          <h1>{t(sampling ? "sampleRoom" : "room")}</h1>
          {sampling ? (
            <p>{t("sampleNote")}</p>
          ) : (
            voices.length > 0 && (
              <p>
                {locale === "hi"
                  ? `${voices.length} ${voices.length === 1 ? "याद" : "यादें"}`
                  : `${voices.length} ${voices.length === 1 ? "memory" : "memories"}`}
              </p>
            )
          )}
        </div>
        <Badge tone="success" dot>
          {live ? "Sarvam" : t("local")}
        </Badge>
        <select
          aria-label="Language"
          value={locale}
          disabled={locked}
          onChange={(e) => langChange(languageSchema.parse(e.target.value))}
        >
          <Options />
        </select>
        {auth && <Login />}
      </header>
      <div className="world">
        {voiceView && visible.length > 0 ? (
          <VoiceWorld
            objects={visible}
            reset={reset}
            focus={
              playing === null ? null : (voices[playing]?.objectId ?? null)
            }
            highlight={highlighted}
            ghostLabel={t("notYet")}
            described={sampling ? known : new Set(available.map((o) => o.id))}
            selected={voiceId}
            onSelect={(id) => select(id?.replace(/^charpai-/, "bed-") ?? null)}
          />
        ) : (
          <World
            items={visible}
            reset={reset}
            focusId={focusId}
            selectedObjectId={selectedObjectId}
            onSelect={select}
            previewIds={choosing ? beds.map((o) => o.id) : []}
          />
        )}
      </div>
      {welcome && !sampling && !voiceId && !sheet && !offerMarker && (
        <div className="courtyard-start">
          {/* Other languages already use their question as the room heading. */}
          <p>{copy ? t("hint") : t("title")}</p>
          <button
            disabled={busy || recording}
            onClick={() => toggleExample(true)}
          >
            <House size={17} aria-hidden />
            {t("sampleRoom")}
          </button>
        </div>
      )}
      {voiceView && voiceId && !pending && (playing === null || voices[playing]?.objectId === voiceId) && (
        <VoiceCard
          addMemory={() => { setPlaying(null); openSheet(true); }}
          key={[voiceId, voices.length, target].join(":")}
          advance={() => setPlaying((n) => n !== null && n === playing ? n + 1 : n)}
          scene={assetNames(visible)}
          remember={remember}
          compact={playing !== null}
          pause={() => setPlaying(null)}
          id={voiceId}
          live={live}
          active={playing === null ? undefined : voices[playing]}
          voices={voices}
          t={t}
          close={() => select(null)}
        />
      )}
      {voiceView && roster.length > 0 && (welcome || !voiceId) && (
        <nav className="people" aria-label={t("peopleTitle")}>
          <span className="people-label">{t("peopleTitle")}?</span>
          {roster.map((entry) => (
            <button
              key={entry.name}
              className={person === entry.name ? "on" : ""}
              aria-pressed={person === entry.name}
              onClick={() =>
                pickPerson(person === entry.name ? null : entry.name)
              }
            >
              <span className="initial" aria-hidden="true">
                {Array.from(entry.name)[0]}
              </span>
              <b>{entry.name}</b>
              <small>{entry.relation}</small>
              <em>
                {names[entry.language][1]} · {entry.objectIds.length}
              </em>
            </button>
          ))}
        </nav>
      )}
      {!!scene.length && (!pending || moving) && (
        <ObjectPicker
          items={visible}
          selectedObjectId={selectedObjectId}
          onSelect={select}
          busy={busy}
          inspecting={!!focusId}
          onFocus={() => {
            focus(focusId ? null : selectedObjectId);
            center(reset + 1);
          }}
          moving={moving}
          onMove={(next) => {
            const bed = next.find((o) => o.id === selectedObjectId)!;
            const original = scene.find((o) => o.id === selectedObjectId)!;
            show(bed.x === original.x && bed.z === original.z ? null : next);
          }}
        />
      )}
      {!pending && (
        <div className="studio-visit">
          {(["village", "city"] as const).map((setting) => (
            <button
              key={setting}
              disabled={busy}
              onClick={() => tourMode({ setting, draft: null })}
            >
              {setting === "village" ? (
                <Trees size={17} />
              ) : (
                <Building2 size={17} />
              )}
              {setting === "village"
                ? locale === "hi"
                  ? "गाँव घूमें"
                  : (copy?.village ?? "Explore village")
                : locale === "hi"
                  ? "शहर घूमें"
                  : (copy?.city ?? "Explore city")}
            </button>
          ))}
          {!!scene.length && (
            <button
              aria-pressed={voiceMode}
              onClick={() => {
                setPlaying(null);
                pickPerson(null);
                showVoices(!voiceMode);
                focus(null);
              }}
            >
              {locale === "hi" ? "आवाज़ें" : "Voices"}
            </button>
          )}
        </div>
      )}
      {wholeRoom && voiceView && !!voices.length && (
        <RoomLanguage
          voices={voices}
          target={locale === "hi" ? "hi" : "en"}
          live={live}
          onPick={(objectId) => {
            const id = objectId.replace(/^charpai-/, "bed-");
            if (visible.some((o) => o.id === id)) onSelect(id);
          }}
        />
      )}
      {!pending && !sampling && !offerMarker && !voiceMode && !recording && !busy && scrub === null && remembered.length > 0 && (
        <ol
          className="moments"
          aria-label={
            locale === "hi"
              ? "यह आँगन कैसे याद हुआ"
              : "How this room was remembered"
          }
        >
          {remembered.map((moment, index) => (
            <li key={moment.at}>
              <button
                onClick={() => {
                  setPlaying(null);
                  openSheet(false);
                  onSelect(null);
                  setScrub(moment.at);
                }}
              >
                <span className="moment-n">{index + 1}</span>
                {moment.note ? (
                  <>
                    <span className="moment-said" dir="auto">
                      {moment.note}
                    </span>
                    <span className="moment-what">
                      {momentLabel(moment, locale)}
                    </span>
                  </>
                ) : (
                  <span className="moment-what">
                    {momentLabel(moment, locale)}
                  </span>
                )}
              </button>
            </li>
          ))}
        </ol>
      )}
      <aside className="studio-tools">
        {voiceView && !!voices.length && (
          <button
            title={t("playRoom")}
            aria-pressed={playing !== null}
            className={playing !== null ? "on" : ""}
            onClick={() => {
              if (playing === null) {
                setPlaying(0);
              } else {
                select(null);
              }
            }}
          >
            {playing === null ? (
              <Play size={17} fill="currentColor" />
            ) : (
              <Pause size={17} fill="currentColor" />
            )}
          </button>
        )}
        {voiceView && !!voices.length && (
          <button
            aria-pressed={wholeRoom}
            className={wholeRoom ? "on" : ""}
            title={
              locale === "hi"
                ? "सारा आँगन, तुम्हारी भाषा में"
                : "The whole room, in your language"
            }
            onClick={() => setWholeRoom(!wholeRoom)}
          >
            <Languages size={18} />
          </button>
        )}
        {!pending && (
          <a
            className="plan-link"
            aria-label={locale === "hi" ? "नक्शा" : (copy?.plan ?? "Room plan")}
            href="/room/demo-home"
            target="_blank"
            rel="noopener"
          >
            <PanelsTopLeft size={18} />
            <span>
              {locale === "hi" ? "नक्शा" : (copy?.plan ?? "Room plan")} ↗
            </span>
          </a>
        )}
        <button
          title="Reset view"
          onClick={() => {
            focus(null);
            center(reset + 1);
          }}
        >
          <RotateCcw size={19} />
        </button>
        <button
          title={t("undo")}
          disabled={
            steps.length === 1 || !!pending || busy || choosing || scrub !== null
          }
          onClick={() => commit(steps.slice(0, -1))}
        >
          <Undo2 size={19} />
        </button>
      </aside>
      <section
        className="studio-composer t-panel-slide"
        key={scrub !== null ? "moment" : pending ? "review" : "describe"}
      >
        {naming !== null && (
          <MarkerDialog
            hi={locale === "hi"}
            initial={naming}
            onClose={() => setNaming(null)}
            onPreview={(name) => {
              const base = pending ?? scene;
              const marker = makeMarker(base, name);
              if (!marker) return;
              setNaming(null);
              focus(null);
              onSelect(null);
              show([...base, marker]);
            }}
          />
        )}
        {scrub !== null ? (
          <div className="row">
            <b>
              {locale === "hi"
                ? `पल ${remembered.findIndex((m) => m.at === scrub) + 1} / ${remembered.length}`
                : `Moment ${remembered.findIndex((m) => m.at === scrub) + 1} of ${remembered.length}`}
            </b>
            <button className="accent" onClick={() => setScrub(null)}>
              {locale === "hi" ? "अभी पर लौटें" : "Back to now"}
            </button>
          </div>
        ) : pending ? (
          <>
          <div className="row">
            <b>
              {t("preview")} ·{" "}
              {moving && selected
                ? t("move") + " · " + objectLabel(selected, locale)
                : [describeChanges(
                    assetNames(scene),
                    assetNames(pending),
                    locale,
                  ), newMarker && markerAction + " · " + newMarker.label].filter(Boolean).join(", ")}
              {engine && (
                <>
                  {" "}
                  <small className="engine" dir="ltr">
                    {engine}
                  </small>
                </>
              )}
            </b>
            <button onClick={() => show(null)}>{t("cancel")}</button>
            <button
              className="accent"
              onClick={() => {
                commit(appendStep(steps, pending), newMarker ? "" : text);
                show(null);
                if (!moving) change("");
                if (newMarker) onSelect(newMarker.id);
              }}
            >
              {t("keep")}
            </button>
          </div>
          {!moving && !newMarker && text && markerPosition(pending) && (
            <button className="marker-offer" onClick={() => setNaming(suggestedName(text))}>
              {locale === "hi" ? "छूटी हुई चीज़ का निशान लगाएँ" : "Mark a missing object"}
            </button>
          )}
          </>
        ) : (
          <>
                    {askOpen && (
                      <form
                        className="ask"
                        onSubmit={(e) => {
                          e.preventDefault();
                          const q = question.trim();
                          if (!q) return;
                          const found = askRoom(q, voices);
                          setAnswer({ q, found });
                          // Show the object the answer came from, so the words and
                          // the thing they describe are never separated.
                          const id = found?.memory.objectId.replace(/^charpai-/, "bed-");
                          if (id && visible.some((o) => o.id === id)) onSelect(id);
                        }}
                      >
                        <input
                          dir="auto"
                          aria-label={
                            locale === "hi"
                              ? "इस आँगन के बारे में पूछें"
                              : "Ask about this room"
                          }
                          placeholder={
                            locale === "hi"
                              ? "इस आँगन के बारे में पूछें…"
                              : "Ask about this room…"
                          }
                          maxLength={200}
                          value={question}
                          onChange={(e) => {
                            setQuestion(e.target.value);
                            setAnswer(null);
                          }}
                        />
                        <button className="accent" disabled={!question.trim()}>
                          {locale === "hi" ? "पूछें" : "Ask"}
                        </button>
                      </form>
                    )}
                    {answer && (
                      <p className="answer" role="status" dir="auto">
                        {answer.found
                          ? `${answer.found.memory.speaker}: ${answer.found.memory.original}`
                          : locale === "hi"
                            ? "कोई मिलती-जुलती याद नहीं मिली। किसी का नाम या किसी चीज़ का नाम पूछें।"
                            : locale === "en"
                              ? "No matching memory yet. Try a person or an object in this room."
                              : t("undescribed")}
                      </p>
                    )}
            {voiceView && !recording && !busy && (
              <div className="memory-actions">
                <button
                  className="accent add-memory"
                  onClick={() => {
                    setPlaying(null);
                    openSheet(true);
                  }}
                >
                  <PenLine size={16} />
                  {t("addMemory")}
                </button>
                {sampling && (
                  <button
                    aria-expanded={askOpen}
                    onClick={() => {
                      setAnswer(null);
                      setAskOpen(!askOpen);
                    }}
                  >
                    {locale === "hi" ? "आँगन से पूछें" : "Ask the room"}
                  </button>
                )}
                {sampling && (
                  <button onClick={() => toggleExample(false)}>
                    {t("exitSample")}
                  </button>
                )}
                {sampling && (
                  <button
                    onClick={() => {
                      toggleExample(false);
                      show(place(demoRoom));
                    }}
                  >
                    <House size={16} />
                    {locale === "hi" ? "यह आँगन चुनें" : "Use this courtyard"}
                  </button>
                )}
              </div>
            )}
            {sampling && (
              <p className="sample-hint">
                {locale === "hi"
                  ? "यह उदाहरण है। अपना आँगन लिखने के लिए “उदाहरण बंद करें” चुनें।"
                  : "This is the sample. To describe your own place, choose Exit sample."}
              </p>
            )}
            {!sampling && (
              <>
                {!busy && !recording && engine && (
                  <small className="engine" dir="ltr">
                    {engine}
                  </small>
                )}
                <p role="status" dir="auto">
                  {busy
                    ? "…"
                    : recording
                      ? locale === "hi"
                        ? "निर्देश सुन रहे हैं…"
                        : "Voice command in progress…"
                      : msg}
                  {offerMarker && !busy && !recording && (
                    <button className="marker-offer" onClick={() => setNaming(suggestedName(text))}>
                      {locale === "hi" ? "निशान लगाएँ" : "Add a named marker"}
                    </button>
                  )}
                </p>
                {!auth &&
                  !msg &&
                  !busy &&
                  (storage === "failed" || scene.length > 0) && (
                    <div className="save-status" role="status">
                      {t(storage === "failed" ? "failed" : "saved")}
                    </div>
                  )}
                {choosing ? (
                  <nav
                    aria-label={
                      locale === "hi" ? "कौन सी चारपाई?" : "Which charpai?"
                    }
                  >
                    <strong>
                      {locale === "hi" ? "कौन सी चारपाई?" : "Which charpai?"}
                    </strong>
                    {beds.map((bed) => (
                      <button key={bed.id} onClick={() => chooseBed(bed.id)}>
                        {objectLabel(bed, locale)}
                      </button>
                    ))}
                    <button onClick={() => ask(false)}>{t("cancel")}</button>
                  </nav>
                ) : (
                  <nav>
                    {!recording && (
                      <>
                        <button
                          type="button"
                          aria-expanded={askOpen}
                          onClick={() => {
                            setAnswer(null);
                            setAskOpen(!askOpen);
                          }}
                        >
                          {locale === "hi" ? "आँगन से पूछें" : "Ask the room"}
                        </button>
                        <button
                          type="button"
                          aria-expanded={promptsOpen}
                          onClick={() => setPromptsOpen(!promptsOpen)}
                        >
                          {t("prompts")}
                        </button>
                        {promptsOpen &&
                          (exampleLanguage !== "en" && exampleLanguage !== "hi"
                            ? (auto ? promptSample : sample).slice(0, 3)
                            : [
                                "Ek bada aangan tha",
                                "तीन दीवारें",
                                "Neem + two charpais",
                                "Radio",
                              ]
                          ).map((s) => (
                            <button
                              disabled={busy}
                              key={s}
                              onClick={() => change(s, auto && promptSample.includes(s) ? ui : undefined)}
                            >
                              {s}
                            </button>
                          ))}
                        <select
                          value=""
                          aria-label={t("addProps")}
                          disabled={busy || (assetNames(scene).length === maxObjects && !markerPosition(scene))}
                          onChange={(e) => {
                            const value = e.target.value;
                            if (!value) return;
                            if (value === "marker") return setNaming("");
                            const extra = assets.filter((a) => a === value);
                            const next = propose(
                              assetNames(scene),
                              value === "all" ? [...assets, "charpai"] : extra,
                            );
                            if (next.length > assetNames(scene).length) {
                              say("");
                              focus(null);
                              onSelect(null);
                              show(placeWithMarkers(next, scene));
                            }
                          }}
                        >
                          <option value="" disabled>
                            ＋ {t("addProps")}
                          </option>
                          <option value="all">{t("furnished")}</option>
                          <option value="marker" disabled={!markerPosition(scene)}>{markerAction}</option>
                          {assets.map((asset) => (
                            <option
                              key={asset}
                              disabled={
                                scene.filter((o) => o.asset === asset).length >=
                                (asset === "charpai" ? 2 : 1)
                              }
                              value={asset}
                            >
                              {(asset === "floor"
                                ? copy?.courtyard
                                : asset === "left" ||
                                    asset === "right" ||
                                    asset === "back"
                                  ? undefined
                                  : copy?.[asset]) ??
                                catalogue[asset][locale === "hi" ? "hi" : "en"]}
                            </option>
                          ))}
                        </select>
                      </>
                    )}
                  </nav>
                )}
                <form
                  className="row"
                  onSubmit={(e) => {
                    e.preventDefault();
                    submit();
                  }}
                >
                  {live && !recording && (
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
                    </>
                  )}
                  {!recording && (
                    <button
                      type="button"
                      aria-label="Translate memory"
                      title={
                        auto && autoCaption
                          ? "Translate Hindi / English"
                          : "Translate to " + names[target][0]
                      }
                      disabled={!text.trim() || busy}
                      onClick={() => submit(undefined, true)}
                    >
                      <Languages />
                    </button>
                  )}
                  <input
                    dir="auto"
                    aria-label={t("hint")}
                    disabled={busy || recording}
                    maxLength={500}
                    placeholder={t("hint")}
                    value={text}
                    onChange={(e) => change(e.target.value)}
                  />
                  {!busy && !sheet && (
                    <span className="command-mic">
                      {live ? (
                        <Voice
                          hi={locale === "hi"}
                          command
                          onText={change}
                          onActive={(active) => {
                            if (active) setEngine("");
                            setRecording(active);
                          }}
                        />
                      ) : (
                        <BrowserDictation
                          hi={locale === "hi"}
                          language={auto ? ui : lang}
                          onText={change}
                          onActive={setRecording}
                        />
                      )}
                    </span>
                  )}
                  <button
                    className="accent"
                    disabled={!text.trim() || busy || recording}
                    aria-label={t("preview")}
                  >
                    <ArrowUp />
                  </button>
                </form>
                {!recording && (
                  <label className="caption-select">
                    {copy?.caption ?? (locale === "hi" ? "अनुवाद" : "Captions")}
                    <select
                      aria-label="Read captions in"
                      value={captionTarget}
                      disabled={busy}
                      onChange={(e) =>
                        onCaption(languageSchema.parse(e.target.value))
                      }
                    >
                      <Options />
                    </select>
                  </label>
                )}
              </>
            )}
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
        <section
          onKeyDown={(e) => {
            if (e.key === "Escape") openSheet(false);
          }}
          className="sheet"
          role="dialog"
          aria-label={t("addMemory")}
        >
          <form
            onSubmit={(event) => {
              event.preventDefault();
              saveMemory();
            }}
          >
            <p>
              {t("memoryFor")} ·{" "}
              {targetItem ? objectLabel(targetItem, locale) : t("roomMemory")}
            </p>
            <input
              autoFocus
              dir="auto"
              maxLength={500}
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
          <small>{t(sampling ? "sampleDraft" : "saved_local")}</small>
          <MemoryTools
            key={memoryTarget}
            stories={voices}
            lang={lang}
            draft={draft}
            onDraft={write}
            onFind={(id) => {
              onSelect(sceneKey(id));
              openSheet(false);
            }}
          />
        </section>
      )}
    </>
  );
}
