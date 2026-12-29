"use client";
import { multiStoreyDescription } from "../../../lib/placement/interview";
import { catalogue } from "../../../lib/catalogue";
import { wings, rooms } from "../../../lib/placement/home";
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
import {
  descriptionLimit,
  positionsSchema,
} from "../../../lib/placement/description";
import { featureName, rooftop } from "../../../lib/placement/homeFeatures";
import { groupLabels } from "../../../lib/placement/markers";
import { householdLabel } from "../../../lib/placement/household";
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
  supportsMarkers = false,
}: {
  supportsMarkers?: boolean;
  guided?: boolean;
  privateEditor?: boolean;
  first?: boolean;
  onSetting?: (setting: Home["setting"]) => void;
  draftRef?: {
    current: {
      text: string;
      setting: Home["setting"];
      consent?: boolean;
    } | null;
  };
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
  const [consent, allow] = useState(() => draftRef?.current?.consent ?? false);
  const [text, write] = useState(() => draftRef?.current?.text ?? "");
  useEffect(() => {
    onSetting?.(setting);
    if (draftRef) draftRef.current = { text, setting, consent };
  }, [draftRef, setting, text, onSetting, consent]);
  const limit = privateEditor ? descriptionLimit : 500;
  const overLimit = text.length > limit;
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
  const matched =
    guided && !consent && !overLimit && text.trim()
      ? localDescription(text, base, lang)
      : null;
  const recognised =
    matched && !matched.tooLarge
      ? [
          ...(matched.passage ? [matched.passage] : []),
          ...[matched.plan, matched.plan?.upper].flatMap((level, i) =>
            level
              ? wings.flatMap((side) => {
                  const room = level[side];
                  if (
                    room === "none" ||
                    room === (i ? home.upper : home)?.[side]
                  )
                    return [];
                  return [
                    (i ? t("Upstairs", "ऊपर") + " · " : "") +
                      t(rooms[room][0], rooms[room][1]),
                  ];
                })
              : [],
          ),
          ...(matched.features ?? []).map((feature) =>
            featureName(feature, hi),
          ),
          ...[...matched.actions, ...(matched.copies ?? [])].map((a) =>
            t(catalogue[a].en, catalogue[a].hi),
          ),
          ...(matched.households ?? []).map((key) =>
            householdLabel("household:" + key, hi),
          ),
        ]
      : [];
  async function describe() {
    if (busy || overLimit || !text.trim()) return;
    const job = new AbortController();
    task.current = job;
    wait(true);
    warn("");
    try {
      const details =
        matched ?? (privateEditor ? localDescription(text, base, lang) : null);
      if (details?.tooLarge) {
        warn(
          hi
            ? "एक बार में कम चीज़ें जोड़ें।"
            : "This preview is too large. Add a smaller group at a time.",
        );
        return;
      }
      if (first && guided && houses && supportsMarkers) {
        const multi = multiStoreyDescription(text,lang,base);
        if (multi) {
          preview(multi);
          return;
        }
      }
      let actions = details?.actions ?? fixture(text);
      let plan = details ? details.plan : describeHome(text, base);
      let positions = details?.positions ?? [];
      const features = details?.features ?? [];
      let newFeatures = [...features];
      let copies = details?.copies ?? [];
      let models = details?.households ?? [];
      if (consent && (live || guided) && !details?.passage) {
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
        if (privateEditor) {
          plan = null;
          if (result.positions !== undefined)
            positions = positionsSchema.parse(result.positions);
        }
        actions = schema.parse(result.actions);
        // Roof markers are outside the provider's room schema. Keep a
        // concrete local match even if the provider asks which wing to use.
        if (
          result.clarification &&
          details &&
          features.some((f) => rooftop(f.kind))
        ) {
          plan = details.plan;
          actions = details.actions;
          positions = details.positions ?? [];
        } else if (result.clarification) {
          plan = null;
          actions = [];
          positions = [];
          models = [];
          newFeatures = [];
          copies = [];
        } else {
          if (result.home) plan = homeSchema.strict().parse(result.home);
          if (details?.actions.includes("pump") && !actions.includes("pump"))
            actions = [...actions, "pump"];
          if (features.length && details) {
            // The provider schema knows only three standard room types.
            // Reconcile explicit local rooms before projecting named rooms.
            if (details.plan) plan = details.plan;

            if (
              features.some((f) => f.kind === "mango") &&
              !details.actions.includes("neem")
            )
              actions = actions.filter((a) => a !== "neem");
          }
        }
      }
      if (job.signal.aborted) return;
      positions = positions.filter(
        (p) => assets.includes(p.asset) || actions.includes(p.asset),
      );
      if (
        privateEditor &&
        !supportsMarkers &&
        (newFeatures.length ||
          models.length ||
          copies.length ||
          details?.passage)
      ) {
        warn(
          t(
            "This room needs an update to add objects.",
            "चीज़ें जोड़ने के लिए कमरा अपडेट करें।",
          ),
        );
        return;
      }
      const markers = [
        ...newFeatures.map((f) => featureName(f, hi)),
        ...copies.map((a) => (hi ? catalogue[a].hi : catalogue[a].en)),
        ...models.map((key) => householdLabel("household:" + key, hi)!),
        ...(details?.passage ? [details.passage] : []),
      ].map((label, i) => ({
        id: crypto.randomUUID(),
        label,
        side: newFeatures[i]?.side,
        location: details?.copyPositions?.[i - newFeatures.length],
      }));
      const arranged = houses && (positions.length > 0 || markers.length > 0);
      if (
        privateEditor &&
        !arranged &&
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
      if (!actions.length && !arranged && !(houses && plan)) {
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
          ? {
              type: "house",
              home: plan ?? base,
              assets: actions,
              positions,
              markers,
            }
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
                {first && !text && (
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
                maxLength={privateEditor ? undefined : 500}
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
            <div className={s.mode}>
              <span>
                {consent
                  ? "Sarvam 105B"
                  : t("This browser only", "सिर्फ़ इस ब्राउज़र में")}
              </span>
              <bdi role={overLimit ? "alert" : undefined} dir="ltr">
                {text.length} / {limit}
              </bdi>
            </div>
            {recognised.length > 0 && (
              <p className={s.detected}>
                {t("Preview", "झलक")} · {groupLabels(recognised).join(" · ")}
              </p>
            )}
            <div className={s.speak}>
              <Voice
                hi={hi}
                command
                uiLanguage={lang}
                guided
                enabled
                disabled={busy}
                onActive={speak}
                onText={(value) => {
                  write((previous) =>
                    [previous.trim(), value.trim()].filter(Boolean).join(" "),
                  );
                  warn("");
                }}
              />
            </div>
            <div className={s.dictationNote}>
              <small className={s.centerHint}>
                {t(
                  "The mic sends your voice to Sarvam for typing.",
                  "माइक से आपकी आवाज़ लिखने के लिए Sarvam को भेजी जाती है।",
                )}
              </small>
              <button
                type="button"
                aria-pressed={consent}
                disabled={busy || speaking}
                onClick={() => {
                  allow(!consent);
                  warn("");
                }}
              >
                {consent
                  ? t(
                      "Sharing text and layout with Sarvam · Turn off",
                      "विवरण और नक्शा Sarvam को भेजेंगे · बंद करें",
                    )
                  : t(
                      "Use Sarvam for text and layout too",
                      "विवरण और नक्शा भी Sarvam को भेजें",
                    )}
              </button>
            </div>
            <button
              className={s.primary}
              disabled={
                busy ||
                overLimit ||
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
            maxLength={privateEditor ? undefined : 500}
            value={text}
            disabled={busy || speaking}
            onChange={(e) => write(e.target.value)}
          />
          {privateEditor && (
            <bdi role={overLimit ? "alert" : undefined} dir="ltr">
              {text.length} / {limit}
            </bdi>
          )}
          {!privateEditor && (
            <button disabled={busy || speaking} onClick={() => write(example)}>
              {t("Try a Hindi example", "उदाहरण")}
            </button>
          )}
          {live && (
            <div className={s.dictationNote}>
              <small className={s.centerHint}>
                {t(
                  "The mic sends your voice to Sarvam for typing.",
                  "माइक से आपकी आवाज़ लिखने के लिए Sarvam को भेजी जाती है।",
                )}
              </small>
              <button
                type="button"
                aria-pressed={consent}
                disabled={busy || speaking}
                onClick={() => {
                  allow(!consent);
                  warn("");
                }}
              >
                {consent
                  ? t(
                      "Sharing text and layout with Sarvam · Turn off",
                      "विवरण और नक्शा Sarvam को भेजेंगे · बंद करें",
                    )
                  : t(
                      "Use Sarvam for text and layout too",
                      "विवरण और नक्शा भी Sarvam को भेजें",
                    )}
              </button>
            </div>
          )}
          {live ? (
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
            disabled={!text.trim() || overLimit || busy || speaking}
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
