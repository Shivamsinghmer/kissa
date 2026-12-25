"use client";
import { Badge } from "./Badge";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { describeChanges } from "../lib/catalogue";
import { NextIntlClientProvider, useLocale, useTranslations } from "next-intl";
import { create } from "zustand";
import {
  Sun,
  RotateCcw,
  Undo2,
  ArrowUp,
  Languages,
  AudioLines,
} from "lucide-react";
import { Scene, propose, schema } from "../lib/scene";
import { describedIds, voiceFor } from "../lib/voices";
const World = dynamic(() => import("./world"), { ssr: false });
const Login = dynamic(() => import("./login"), { ssr: false });
const messages = {
  en: {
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
    translation: "In English",
    undescribed:
      "Nobody has described this yet. Speak about it and it fills in.",
    voiceNote: "Fixture voice, spoken by this browser.",
    close: "Close",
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
    translation: "हिंदी में",
    undescribed: "इस पर अभी किसी ने कुछ नहीं कहा। जैसे ही कोई बोलेगा, यह भर जाएगा।",
    voiceNote: "डेमो आवाज़, इसी ब्राउज़र से।",
    close: "बंद करें",
  },
};
const useHistory = create<{ steps: Scene[] }>(() => ({ steps: [[]] }));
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
        <header>
          <strong>
            <Sun size={32} />
            kissa
          </strong>
          <Badge tone="success" dot>
            {props.live ? "Sarvam" : messages[lang].local}
          </Badge>
          <select
            aria-label="Language"
            value={lang}
            onChange={(e) => set(e.target.value as typeof lang)}
          >
            <option value="en">English</option>
            <option value="hi">हिन्दी</option>
          </select>
          {props.auth && <Login />}
        </header>
        <Editor {...props} />
      </main>
    </NextIntlClientProvider>
  );
}
function VoiceCard({
  id,
  t,
  close,
}: {
  id: string;
  t: (key: string) => string;
  close: () => void;
}) {
  const voice = voiceFor(id);
  const speak = () => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(voice ? voice.original : id);
    utterance.lang = voice?.language === "hi" ? "hi-IN" : "en-IN";
    utterance.rate = 0.92;
    window.speechSynthesis.speak(utterance);
  };
  return (
    <section className="voice-card" aria-live="polite">
      {voice ? (
        <>
          <div className="row">
            <b>{voice.speaker}</b>
            <small>
              {voice.relation} · {voice.when}
            </small>
            <button className="accent" onClick={speak}>
              {t("play")}
            </button>
            <button onClick={close} aria-label={t("close")}>
              ×
            </button>
          </div>
          <p className="original" lang={voice.language}>
            {voice.original}
          </p>
          <p className="translation">
            <small>{t("translation")}</small> {voice.translation}
          </p>
          <small>{t("voiceNote")}</small>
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

function Editor({ live, auth }: Props) {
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
  const [selected, pick] = useState<string | null>(null),
    [pending, show] = useState<Scene | null>(null),
    [text, edit] = useState(""),
    [msg, say] = useState(""),
    [busy, wait] = useState(false),
    [reset, center] = useState(0);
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
      <div className="world">
        <World
          items={pending ?? scene}
          reset={reset}
          described={describedIds(pending ?? scene)}
          selected={selected}
          onSelect={pick}
        />
      </div>
      {selected && <VoiceCard id={selected} t={t} close={() => pick(null)} />}
      {!scene.length && !pending && <h1 key={t("title")}>{t("title")}</h1>}
      <aside>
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
    </>
  );
}
