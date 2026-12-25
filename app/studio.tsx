"use client";
import {
  defaultHome,
  describeHome,
  homeSchema,
  type Home,
} from "../lib/placement/home";
import { Badge } from "./Badge";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { catalogue, describeChanges } from "../lib/catalogue";
import { NextIntlClientProvider, useLocale, useTranslations } from "next-intl";
import ObjectPicker, { objectLabel } from "../components/studio/ObjectPicker";
import { Voice } from "../components/studio/walk/Voice";
import type { PlacedObject, SelectionHandler } from "../lib/contracts/scene";
import {
  appendStep,
  assetNames,
  bedCommand,
  nudge,
  loadDemo,
  place,
  saveDemo,
} from "../lib/placement/demo";
import {
  Sun,
  RotateCcw,
  Undo2,
  ArrowUp,
  Languages,
  AudioLines,
} from "lucide-react";
import { assets, maxObjects, propose } from "../lib/scene";
const Walk = dynamic(() => import("../components/studio/walk/Walk"), {
  ssr: false,
});
import { describedIds, voiceFor } from "../lib/voices";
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
    translation: "In English",
    undescribed:
      "Nobody has described this yet. Speak about it and it fills in.",
    voiceNote: "Fixture voice, spoken by this browser.",
    close: "Close",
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
    translation: "हिंदी में",
    undescribed: "इस पर अभी किसी ने कुछ नहीं कहा। जैसे ही कोई बोलेगा, यह भर जाएगा।",
    voiceNote: "डेमो आवाज़, इसी ब्राउज़र से।",
    close: "बंद करें",
  },
};
type Props = { live: boolean; auth: boolean };
export default function Studio(props: Props) {
  const [lang, set] = useState<"hi" | "en">("en");
  return (
    <NextIntlClientProvider
      locale={lang}
      messages={messages[lang]}
      timeZone="Asia/Kolkata"
    >
      <main className="kissa-studio" lang={lang}>
        <header className="studio-header">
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
  useEffect(() => () => window.speechSynthesis?.cancel(), [id]);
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
            <small>{voice.language === "hi" ? "English" : "हिन्दी"}</small>{" "}
            {voice.translation}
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
  const [steps, setSteps] = useState<PlacedObject[][]>([[]]);
  const [voices, showVoices] = useState(false);
  const [focusId, focus] = useState<string | null>(null);
  const [selectedObjectId, onSelect] = useState<string | null>(null);
  const [choosing, ask] = useState(false);
  const [recording, setRecording] = useState(false);
  const [pending, show] = useState<PlacedObject[] | null>(null);
  const scene = steps.at(-1)!;
  const moving = !!pending && pending.length === scene.length;
  const visible = pending ?? scene;
  // The voice fixtures use charpai-N. The room client and demo cache use bed-N.
  const voiceId = selectedObjectId?.replace(/^bed-/, "charpai-") ?? null;
  const voiceView = voices && !focusId && !!scene.length;
  const selected = visible.find((o) => o.id === selectedObjectId);
  const beds = scene.filter((o) => o.asset === "charpai");
  function chooseBed(id: string) {
    ask(false);
    focus(null);
    onSelect(id);
    const direction = bedCommand(text)?.direction;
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
      setStorage("ready");
    } catch {
      setStorage("failed");
    }
  }, [auth]);
  function commit(steps: PlacedObject[][]) {
    setSteps(steps);
    if (!steps.at(-1)!.some((o) => o.id === focusId)) focus(null);
    if (!steps.at(-1)!.some((o) => o.id === selectedObjectId)) onSelect(null);
    if (auth) return;
    try {
      saveDemo(localStorage, steps);
      setStorage("ready");
    } catch {
      setStorage("failed");
    }
  }
  const [text, edit] = useState(""),
    [msg, say] = useState(""),
    [busy, wait] = useState(false),
    [reset, center] = useState(0);
  function change(s: string) {
    ask(false);
    edit(s);
    say("");
  }
  async function submit(file?: File, translate = false) {
    if (busy || recording) return;
    ask(false);
    if (!file && !translate) {
      if (bedCommand(text)) {
        if (!beds.length)
          return say(
            locale === "hi" ? "पहले चारपाई जोड़ें।" : "Add a charpai first.",
          );
        if (beds.length === 1) return chooseBed(beds[0].id);
        focus(null);
        showVoices(false);
        onSelect(null);
        ask(true);
        say("");
        return;
      }
      const draft = describeHome(text, plan);
      if (
        draft &&
        /city|town|sheher|shahar|शहर|village|gaon|gaav|गाँव|गांव|house|home|kitchen|bedroom|living|sitting|baithak|rasoi|घर|रसोई|शयन|बैठक/i.test(
          text,
        )
      ) {
        tourMode({ setting: plan.setting, draft });
        return;
      }
    }
    const data = new FormData();
    data.set("text", text);
    scene.forEach(({ asset }) => data.append("asset", asset));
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
      const next = propose(assetNames(scene), body.actions);
      if (next.length === scene.length) return say(t("empty"));
      focus(null);
      show(place(next, scene));
    } catch {
      say("Could not connect. Try again.");
    } finally {
      wait(false);
    }
  }
  if (storage === "loading") return null;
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
      <div className="world">
        {voiceView ? (
          <VoiceWorld
            objects={visible}
            reset={reset}
            described={describedIds(assetNames(visible))}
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
      {voiceView && voiceId && !pending && (
        <VoiceCard id={voiceId} t={t} close={() => select(null)} />
      )}
      {!scene.length && !pending && (
        <h1 className="studio-title" key={t("title")}>
          {t("title")}
        </h1>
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
              {setting === "village"
                ? locale === "hi"
                  ? "गाँव घूमें"
                  : "Explore village"
                : locale === "hi"
                  ? "शहर घूमें"
                  : "Explore city"}
            </button>
          ))}
          {!!scene.length && (
            <button
              aria-pressed={voices}
              onClick={() => {
                showVoices(!voices);
                focus(null);
              }}
            >
              {locale === "hi" ? "आवाज़ें" : "Voices"}
            </button>
          )}
        </div>
      )}
      <aside className="studio-tools">
        {!pending && (
          <a
            className="plan-link"
            href="/room/demo-home"
            target="_blank"
            rel="noopener"
          >
            {locale === "hi" ? "नक्शा" : "Room plan"} ↗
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
          disabled={steps.length === 1 || !!pending || busy || choosing}
          onClick={() => commit(steps.slice(0, -1))}
        >
          <Undo2 size={19} />
        </button>
      </aside>
      <section
        className="studio-composer t-panel-slide"
        key={pending ? "review" : "describe"}
      >
        {pending ? (
          <div className="row">
            <b>
              {t("preview")} ·{" "}
              {moving && selected
                ? t("move") + " · " + objectLabel(selected, locale)
                : describeChanges(
                    assetNames(scene),
                    assetNames(pending),
                    locale,
                  )}
            </b>
            <button onClick={() => show(null)}>{t("cancel")}</button>
            <button
              className="accent"
              onClick={() => {
                commit(appendStep(steps, pending));
                show(null);
                if (!moving) change("");
              }}
            >
              {t("keep")}
            </button>
          </div>
        ) : (
          <>
            <p role="status">
              {busy
                ? "…"
                : recording
                  ? locale === "hi"
                    ? "निर्देश सुन रहे हैं…"
                    : "Voice command in progress…"
                  : msg}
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
                {live && !busy && (
                  <Voice
                    hi={locale === "hi"}
                    command
                    onText={change}
                    onActive={setRecording}
                  />
                )}
                {!recording && (
                  <>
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
                    <select
                      value=""
                      aria-label={t("addProps")}
                      disabled={busy || scene.length === maxObjects}
                      onChange={(e) => {
                        const value = e.target.value;
                        if (!value) return;
                        const extra = assets.filter((a) => a === value);
                        const next = propose(
                          assetNames(scene),
                          value === "all" ? [...assets, "charpai"] : extra,
                        );
                        if (next.length > scene.length) {
                          say("");
                          focus(null);
                          onSelect(null);
                          show(place(next, scene));
                        }
                      }}
                    >
                      <option value="" disabled>
                        ＋ {t("addProps")}
                      </option>
                      <option value="all">{t("furnished")}</option>
                      {(
                        [
                          "matka",
                          "tulsi",
                          "pump",
                          "trunk",
                          "chair",
                          "lantern",
                          "tea",
                        ] as const
                      ).map((asset) => (
                        <option
                          key={asset}
                          disabled={scene.some((o) => o.asset === asset)}
                          value={asset}
                        >
                          {catalogue[asset][locale === "hi" ? "hi" : "en"]}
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
                disabled={busy || recording}
                maxLength={500}
                placeholder={t("hint")}
                value={text}
                onChange={(e) => change(e.target.value)}
              />
              <button
                className="accent"
                disabled={!text.trim() || busy || recording}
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
