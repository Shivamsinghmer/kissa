"use client";
import { roomText } from "../roomText";
import { useApp } from "../../i18n/AppProviders";
import {
  localDescription,
  addsDetail,
  samePlan,
} from "../../../lib/placement/guidedHome";
import { useEffect, useRef, useState } from "react";
import {
  describeHome,
  homeSchema,
  type Home,
} from "../../../lib/placement/home";
import { fixture, schema, type Scene } from "../../../lib/scene";
import { forgetPlan, studioPlan } from "../../../lib/placement/transfer";
import type { Edit } from "../../../lib/placement/room";
import { Mic, MapPin, Building2, Trees } from "lucide-react";
import { Disclosure } from "./Guide";
import { Voice } from "../walk/Voice";
import s from "./room.module.css";

export function FamilyPlan({
  hi,
  live,
  home,
  assets,
  preview,
  houses,
  guided = false,
  privateEditor = guided,
  first = false,
  draftRef,
  onSetting,
}: {
  guided?: boolean;
  privateEditor?: boolean;
  first?: boolean;
  onSetting?: (setting: Home["setting"]) => void;
  draftRef?: { current: { text: string; setting: Home["setting"] } | null };
  hi: boolean;
  live: boolean;
  home: Home;
  assets: Scene;
  houses: boolean;
  preview: (edit: Edit) => void;
}) {
  const { lang } = useApp();
  const t = (en: string, hindi: string) => roomText(lang, en, hindi);
  const [setting, setSetting] = useState(
    () => draftRef?.current?.setting ?? home.setting,
  );
  const base = guided ? { ...home, setting } : home;
  const [text, write] = useState(() => draftRef?.current?.text ?? "");
  useEffect(() => {
    onSetting?.(setting);
    if (draftRef) draftRef.current = { text, setting };
  }, [draftRef, setting, text, onSetting]);
  const [consent, allow] = useState(false);
  const [busy, wait] = useState(false);
  const [speaking, speak] = useState(false);
  const [error, warn] = useState("");
  useEffect(() => warn(""), [lang]);
  const [carry, load] = useState<ReturnType<typeof studioPlan>>(null);
  const task = useRef<AbortController | null>(null);
  useEffect(() => {
    load(studioPlan());
    return () => task.current?.abort();
  }, []);
  const missing = carry?.assets.filter(
    (a, i, all) =>
      all.slice(0, i + 1).filter((x) => x === a).length >
      assets.filter((x) => x === a).length,
  );
  const example =
    "गाँव में बाईं ओर रसोई, दाईं ओर शयनकक्ष, आँगन में नीम और रेडियो था।";
  async function describe() {
    if (busy || !text.trim()) return;
    const job = new AbortController();
    task.current = job;
    wait(true);
    warn("");
    try {
      let { actions, plan } = privateEditor
        ? localDescription(text, base, lang)
        : { actions: fixture(text), plan: describeHome(text, base) };
      if (consent && (live || guided)) {
        const body = new FormData();
        body.set("text", text);
        if (houses) body.set("home", JSON.stringify(base));
        for (const a of assets) body.append("asset", a);
        const response = await fetch("/api/memory", {
          method: "POST",
          body,
          signal: job.signal,
        });
        if (!response.ok) throw Error();
        const result = await response.json();
        if (privateEditor && !result.clarification && result.engine !== "105b")
          throw Error();
        if (privateEditor) plan = null;
        actions = schema.parse(result.actions);
        if (result.clarification) {
          plan = null;
          actions = [];
        } else if (result.home) plan = homeSchema.strict().parse(result.home);
      }
      if (job.signal.aborted) return;
      if (
        privateEditor &&
        !addsDetail(assets, actions, base, houses ? plan : null)
      ) {
        if (
          !first &&
          houses &&
          setting !== home.setting &&
          plan &&
          samePlan(plan, base)
        ) {
          preview({ type: "house", home: base, assets: [] });
          return;
        }
        warn(
          actions.length
            ? t(
                "This is already in your home. Describe another detail.",
                "यह पहले से आपके घर में है। कुछ और बताइए।",
              )
            : t(
                "No matching room or object. Try a kitchen, a tree or a bed.",
                "कोई कमरा या चीज़ नहीं मिली। रसोई, पेड़ या चारपाई बताकर देखें।",
              ),
        );
        return;
      }
      if (!actions.length && !(houses && plan)) {
        warn(
          t(
            "What should we add? Name a piece or describe one side of the house.",
            "क्या जोड़ना है? एक चीज़ का नाम बताइए।",
          ),
        );
        return;
      }
      preview(
        houses
          ? { type: "house", home: plan ?? base, assets: actions }
          : { type: "add", assets: actions },
      );
    } catch {
      if (!job.signal.aborted)
        warn(
          t(
            "Couldn’t read that. Try again or add pieces by hand.",
            "फिर कोशिश करें या खुद जोड़ें।",
          ),
        );
    } finally {
      if (!job.signal.aborted) wait(false);
    }
  }
  return (
    <>
      {houses && carry && (
        <div className={s.family}>
          <small>
            {t(
              "Studio plan and standard pieces only. No stories, custom markers or recordings. Existing pieces stay put.",
              "सिर्फ़ घर और सामान। आवाज़, नाम और कहानियाँ शामिल नहीं हैं।",
            )}
          </small>
          <button
            onClick={() =>
              preview({ type: "house", ...carry, assets: missing ?? [] })
            }
          >
            {t("Preview studio plan", "नक्शा देखें")}
          </button>
          <button
            onClick={() => {
              forgetPlan();
              load(null);
            }}
          >
            {t("Forget studio plan", "हटाएँ")}
          </button>
        </div>
      )}
      {guided ? (
        <Disclosure
          title={t("Describe your home", "घर के बारे में बताइए")}
          icon={<Mic />}
          active={speaking || busy}
          startOpen={(first || !!text) && !carry}
        >
          <div className={s.compose}>
            {houses && (
              <>
                <div
                  className={s.places}
                  role="group"
                  aria-label={t("Setting", "जगह")}
                >
                  {(["village", "city"] as const).map((place) => (
                    <button
                      type="button"
                      key={place}
                      disabled={busy || speaking}
                      data-place={place}
                      aria-pressed={setting === place}
                      onClick={() => setSetting(place)}
                    >
                      {place === "village" ? <Trees /> : <Building2 />}
                      {place === "village"
                        ? t("Village", "गाँव")
                        : t("City", "शहर")}
                    </button>
                  ))}
                </div>
                {first && (
                  <p>
                    {t(
                      "Start with one detail. Try “The kitchen was on the left.”",
                      "एक बात से शुरू करें। जैसे, ‘बाईं ओर रसोई थी।’",
                    )}
                  </p>
                )}
              </>
            )}
            <label>
              {t("What do you remember?", "आपको क्या याद है?")}
              <textarea
                dir="auto"
                value={text}
                maxLength={500}
                disabled={busy || speaking}
                placeholder={t(
                  "We had a neem tree…",
                  "आँगन में नीम का पेड़ था…",
                )}
                onChange={(e) => {
                  write(e.target.value);
                  warn("");
                }}
              />
            </label>
            <div className={s.speak}>
              <Voice
                hi={hi}
                command
                uiLanguage={lang}
                guided
                enabled={consent}
                disabled={busy}
                onActive={speak}
                onText={(value) => {
                  write((previous) =>
                    [previous.trim(), value.trim()]
                      .filter(Boolean)
                      .join(" ")
                      .slice(0, 500),
                  );
                  warn("");
                }}
              />
            </div>
            <label className={s.permission}>
              <input
                type="checkbox"
                checked={consent}
                disabled={busy || speaking}
                onChange={(e) => {
                  allow(e.target.checked);
                  warn("");
                }}
              />
              {t(
                "Allow Sarvam to process my voice, description and layout.",
                "मेरी आवाज़, विवरण और नक्शा समझने के लिए Sarvam को भेजने दें।",
              )}
            </label>
            <button
              className={s.primary}
              disabled={
                busy ||
                speaking ||
                (!text.trim() && (!houses || first || setting === home.setting))
              }
              onClick={() =>
                text.trim()
                  ? describe()
                  : preview({ type: "house", home: base, assets: [] })
              }
            >
              <MapPin size={19} />
              {busy ? "…" : t("Show me a preview", "पहले देख लें")}
            </button>
            {error && <p role="alert">{error}</p>}
          </div>
        </Disclosure>
      ) : (
        <details className={s.family}>
          <summary>
            {t("Describe your home", "अपने घर के बारे में बताइए")}
          </summary>
          <textarea
            aria-label={t("House description", "घर का विवरण")}
            placeholder={
              privateEditor
                ? t("We had a neem tree…", "आँगन में नीम का पेड़ था…")
                : example
            }
            dir="auto"
            maxLength={500}
            value={text}
            disabled={busy || speaking}
            onChange={(e) => write(e.target.value)}
          />
          {!privateEditor && (
            <button disabled={busy || speaking} onClick={() => write(example)}>
              {t("Try a Hindi example", "उदाहरण")}
            </button>
          )}
          {live && (
            <label>
              <input
                type="checkbox"
                checked={consent}
                disabled={busy || speaking}
                onChange={(e) => allow(e.target.checked)}
              />
              {t(
                "Allow Sarvam to process my voice, description and layout.",
                "आवाज़, विवरण और नक्शा Sarvam को भेजने की अनुमति है।",
              )}
            </label>
          )}
          {consent && live ? (
            <Voice
              hi={hi}
              uiLanguage={lang}
              disabled={busy}
              command
              onActive={speak}
              onText={write}
            />
          ) : (
            <small>
              {privateEditor
                ? t(
                    "Start typing or tap the microphone.",
                    "लिखें या माइक दबाएँ।",
                  )
                : t(
                    "Basic Hindi and English commands work on this device.",
                    "इस डिवाइस पर हिन्दी या अंग्रेज़ी में लिखें।",
                  )}
            </small>
          )}
          <button
            className={s.primary}
            disabled={!text.trim() || busy || speaking}
            onClick={describe}
          >
            {busy ? "…" : t("Preview description", "झलक बनाएँ")}
          </button>
          {error && <p role="alert">{error}</p>}
        </details>
      )}
    </>
  );
}
