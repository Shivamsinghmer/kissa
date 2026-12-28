"use client";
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
  first = false,
  draftRef,
}: {
  guided?: boolean;
  first?: boolean;
  draftRef?: { current: { text: string; setting: Home["setting"] } | null };
  hi: boolean;
  live: boolean;
  home: Home;
  assets: Scene;
  houses: boolean;
  preview: (edit: Edit) => void;
}) {
  const [setting, setSetting] = useState(
    () => draftRef?.current?.setting ?? home.setting,
  );
  const base = guided ? { ...home, setting } : home;
  const [text, write] = useState(() => draftRef?.current?.text ?? "");
  useEffect(() => {
    if (draftRef) draftRef.current = { text, setting };
  }, [draftRef, setting, text]);
  const [consent, allow] = useState(false);
  const [busy, wait] = useState(false);
  const [speaking, speak] = useState(false);
  const [error, warn] = useState("");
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
      let actions = fixture(text);
      let plan = describeHome(text, base);
      if (consent && live) {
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
        actions = schema.parse(result.actions);
        if (result.clarification) {
          plan = null;
          actions = [];
        } else if (result.home) plan = homeSchema.strict().parse(result.home);
      }
      if (job.signal.aborted) return;
      if (!actions.length && !(houses && plan)) {
        warn(
          hi
            ? "क्या जोड़ना है? एक चीज़ का नाम बताइए।"
            : "What should we add? Name a piece or describe one side of the house.",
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
          hi
            ? "फिर कोशिश करें या खुद जोड़ें।"
            : "Couldn’t read that. Try again or add pieces by hand.",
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
            {hi
              ? "सिर्फ़ घर और सामान। आवाज़, नाम और कहानियाँ शामिल नहीं हैं।"
              : "Studio plan and standard pieces only. No stories, custom markers or recordings. Existing pieces stay put."}
          </small>
          <button
            onClick={() =>
              preview({ type: "house", ...carry, assets: missing ?? [] })
            }
          >
            {hi ? "नक्शा देखें" : "Preview studio plan"}
          </button>
          <button
            onClick={() => {
              forgetPlan();
              load(null);
            }}
          >
            {hi ? "हटाएँ" : "Forget studio plan"}
          </button>
        </div>
      )}
      {guided ? (
        <Disclosure
          title={hi ? "घर के बारे में बताइए" : "Describe your home"}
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
                  aria-label={hi ? "जगह" : "Setting"}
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
                        ? hi
                          ? "गाँव"
                          : "Village"
                        : hi
                          ? "शहर"
                          : "City"}
                    </button>
                  ))}
                </div>
                {first && (
                  <p>
                    {hi
                      ? "एक बात से शुरू करें। जैसे, ‘बाईं ओर रसोई थी।’"
                      : "Start with one detail. Try “The kitchen was on the left.”"}
                  </p>
                )}
              </>
            )}
            {live && (
              <>
                <label className={s.permission}>
                  <input
                    type="checkbox"
                    checked={consent}
                    disabled={busy || speaking}
                    onChange={(e) => allow(e.target.checked)}
                  />
                  {hi
                    ? "बोलने के लिए मेरी आवाज़, विवरण और नक्शा Sarvam को भेज सकते हैं।"
                    : "Allow Sarvam to process my voice, description and layout."}
                </label>
                {consent ? (
                  <div className={s.speak}>
                    <Voice hi={hi} command onActive={speak} onText={write} />
                    <strong>
                      {speaking
                        ? hi
                          ? "रिकॉर्डिंग रोकने के लिए फिर दबाएँ"
                          : "Tap again to stop"
                        : hi
                          ? "बोलने के लिए दबाएँ"
                          : "Tap to speak"}
                    </strong>
                  </div>
                ) : (
                  <p>
                    {hi
                      ? "बोलने के लिए अनुमति दें या नीचे लिखें।"
                      : "Allow access to speak, or type below."}
                  </p>
                )}
              </>
            )}
            <label>
              {hi ? "आपको क्या याद है?" : "What do you remember?"}
              <textarea
                dir="auto"
                value={text}
                maxLength={500}
                disabled={busy || speaking}
                placeholder={
                  hi ? "आँगन में नीम का पेड़ था…" : "We had a neem tree…"
                }
                onChange={(e) => write(e.target.value)}
              />
            </label>
            <button
              className={s.primary}
              disabled={
                busy ||
                speaking ||
                (!text.trim() &&
                  (!houses || (!first && setting === home.setting)))
              }
              onClick={() =>
                text.trim()
                  ? describe()
                  : preview({ type: "house", home: base, assets: ["floor"] })
              }
            >
              <MapPin size={19} />
              {busy ? "…" : hi ? "पहले देख लें" : "Show me a preview"}
            </button>
            {error && <p role="alert">{error}</p>}
          </div>
        </Disclosure>
      ) : (
        <details className={s.family}>
          <summary>
            {hi ? "अपने घर के बारे में बताइए" : "Describe your home"}
          </summary>
          <textarea
            aria-label={hi ? "घर का विवरण" : "House description"}
            placeholder={example}
            dir="auto"
            maxLength={500}
            value={text}
            disabled={busy || speaking}
            onChange={(e) => write(e.target.value)}
          />
          <button disabled={busy || speaking} onClick={() => write(example)}>
            {hi ? "उदाहरण" : "Try a Hindi example"}
          </button>
          {live && (
            <label>
              <input
                type="checkbox"
                checked={consent}
                disabled={busy || speaking}
                onChange={(e) => allow(e.target.checked)}
              />
              {hi
                ? "आवाज़, विवरण और नक्शा Sarvam को भेजने की अनुमति है।"
                : "I have permission to send speech, the description and layout to Sarvam."}
            </label>
          )}
          {consent && live ? (
            <Voice hi={hi} command onActive={speak} onText={write} />
          ) : (
            <small>
              {hi
                ? "इस डिवाइस पर हिन्दी या अंग्रेज़ी में लिखें।"
                : "Basic Hindi and English commands work on this device."}
            </small>
          )}
          <button
            className={s.primary}
            disabled={!text.trim() || busy || speaking}
            onClick={describe}
          >
            {busy ? "…" : hi ? "झलक बनाएँ" : "Preview description"}
          </button>
          {error && <p role="alert">{error}</p>}
        </details>
      )}
    </>
  );
}
