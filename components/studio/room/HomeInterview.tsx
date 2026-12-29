import { useRef, useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Trees,
  MapPin,
  AudioLines,
} from "lucide-react";
import {
  advance,
  begin,
  interviewEdit,
  type Interview,
  type HouseEdit,
} from "../../../lib/placement/interview";
import { Prompt } from "./Guide";
import { Mithu, useGuide } from "./Mithu";
import s from "./room.module.css";
import m from "./mithu.module.css";

export function HomeInterview({
  roomId,
  local,
  history,
  update,
  skip,
  preview,
  call,
}: {
  roomId: string;
  local: boolean;
  history: Interview[];
  update: (steps: Interview[]) => void;
  skip: () => void;
  preview: (edit: HouseEdit) => void;
  call?: () => void;
}) {
  const { ask, answer, write, warn, unavailable, t, input, lang, busy, ai } =
    useGuide(roomId, local);
  const state = history.at(-1) ?? begin;
  const { topic, level, setting, floors, people, follow } = state;
  const box = useRef<HTMLDivElement>(null);
  const listen = useRef<HTMLButtonElement>(null);
  const [reading, read] = useState(false);
  const [canListen, setCanListen] = useState(false);
  useEffect(() => setCanListen("speechSynthesis" in window), []);
  useEffect(() => {
    if (history.length) {
      box.current?.focus({ preventScroll: true });
      box.current?.closest("aside")?.scrollTo(0, 0);
      if (!box.current?.closest('[data-calling="true"]'))
        box.current?.parentElement?.scrollIntoView({ block: "nearest" });
    }
  }, [history]);
  const title = {
    place: t("Where was your home?", "आपका घर कहाँ था?"),
    people: t(
      "How many people lived together?",
      "घर में कितने लोग साथ रहते थे?",
    ),
    storeys: people
      ? t(
          "How many floors did the " + people + " of you have?",
          "आप " + people + " लोगों के घर में कितनी मंज़िलें थीं?",
        )
      : t("How many floors were there?", "घर में कितनी मंज़िलें थीं?"),
    rooms:
      level === 1
        ? t(
            "Which rooms were on the ground floor?",
            "भूतल पर कौन-कौन से कमरे थे?",
          )
        : t(
            "Which rooms were on floor " + level + "?",
            "मंज़िल " + level + " पर कौन से कमरे थे?",
          ),
    direction: t(
      "Where was the " + follow?.toLowerCase() + "? ",
      follow + " किस ओर था?",
    ),
    outside:
      setting === "city"
        ? t("What was on the terrace or outside?", "छत पर या बाहर क्या था?")
        : t("What was in the courtyard?", "आँगन में क्या था?"),
    done: t("Shall we see your home?", "अपना घर देखें?"),
  }[topic];
  const numeric = topic === "people" || topic === "storeys";
  const choices = numeric
    ? topic === "people"
      ? ["2", "3", "4", "5", "6"]
      : ["1", "2", "3", "4"]
    : topic === "direction"
      ? [t("Left", "बाएँ"), t("Back", "पीछे"), t("Right", "दाएँ")]
      : [];
  const progress = ["place", "people", "storeys", "rooms", "outside"].indexOf(
    topic === "direction" ? "rooms" : topic,
  );
  const hasDetails = !!Object.keys(state.answers).length || !!state.outside;
  function finish(next: Interview) {
    if (!Object.keys(next.answers).length && !next.outside) {
      skip();
      return;
    }
    preview(interviewEdit(next, lang));
  }
  async function submit(value: string, early = false) {
    if (busy) return;
    try {
      const result =
        topic === "place" || topic === "done"
          ? undefined
          : await ask({ topic, level, setting, people, floors, follow }, value);
      const response = result?.command ?? value;
      let next =
        value && !response
          ? undefined
          : advance(
              state,
              response,
              lang,
              result?.next === "direction"
                ? "direction"
                : result
                  ? "continue"
                  : undefined,
            );
      if (!next) {
        warn(
          numeric
            ? t(
                "Try a number, or skip this question.",
                "संख्या लिखें या यह सवाल छोड़ दें।",
              )
            : t(
                "I couldn’t place that. Try one detail or skip this question.",
                "समझ नहीं आया। एक बात बताइए या यह सवाल छोड़ दें।",
              ),
        );
        return;
      }
      if (topic === "people" && result?.floors) {
        next.floors = result.floors;
        next.topic = "rooms";
      }
      if (result?.next === next.topic && result.question) {
        next.question = result.question;
        next.language = lang;
      }
      update([...history, next]);
      write("");
      if (early || next.topic === "done") finish(next);
    } catch {
      warn(unavailable);
    }
  }
  return (
    <div className={m.interview}>
      <div className={m.identity}>
        {canListen ? (
          <button
            className={m.repeat}
            type="button"
            aria-label={
              reading
                ? t("Stop Mithu", "मिट्ठू को रोकें")
                : t("Hear Mithu’s question", "मिट्ठू का सवाल सुनें")
            }
            onClick={() => listen.current?.click()}
            disabled={busy}
          >
            <Mithu
              size={94}
              mood={
                reading
                  ? "talking"
                  : busy
                    ? "listening"
                    : topic === "done"
                      ? "happy"
                      : "idle"
              }
            />
          </button>
        ) : (
          <Mithu size={94} mood={busy ? "listening" : "idle"} />
        )}
        <div>
          <strong>{t("Hi, I’m Mithu", "नमस्ते, मैं मिट्ठू हूँ")}</strong>
          <small>
            {ai
              ? t("Guided by Sarvam 105B", "Sarvam 105B की मदद से")
              : t(
                  "Let’s remember one detail at a time.",
                  "एक-एक करके घर याद करें।",
                )}
          </small>
        </div>
      </div>
      {topic!=="place" && <div className={m.track} aria-hidden="true">
        {[0, 1, 2, 3, 4].map((n) => (
          <i key={n} data-on={progress < 0 || n <= progress} />
        ))}
      </div>}
      <div
        ref={box}
        tabIndex={-1}
        className={m.step + " t-panel-slide"}
        key={topic + level}
        data-welcome
        data-open="true"
      >
        <div aria-live="polite">
          <Prompt
            mithu
            listenRef={listen}
            onSpeaking={read}
            text={(state.language === lang && state.question) || title}
          />
        </div>
        {topic === "place" ? (
          <>
            {call && (
              <>
              <button className={s.primary} onClick={call}>
                <AudioLines />
                {t("Talk to Mithu", "मिट्ठू से बात करें")}
              </button>
              <p className={s.orChoose}>{t("Or choose below", "या नीचे चुनें")}</p>
              </>
            )}
            <div className={s.places}>
              <button onClick={() => submit("village")}>
                <Trees />
                {t("Village", "गाँव")}
              </button>
              <button onClick={() => submit("city")}>
                <Building2 />
                {t("City", "शहर")}
              </button>
            </div>
            <p>
              {t(
                "I’ll ask about your family, the floors and the rooms. You can skip any question.",
                "मैं परिवार, मंज़िलों और कमरों के बारे में पूछूँगा। आप कोई भी सवाल छोड़ सकते हैं।",
              )}
            </p>
          </>
        ) : topic !== "done" ? (
          <>
            {choices.length > 0 && (
              <div className={m.row}>
                {choices.map((c, i) => (
                  <button
                    disabled={busy}
                    key={c}
                    onClick={() =>
                      submit(
                        topic === "direction"
                          ? ["left", "back", "right"][i]
                          : c,
                      )
                    }
                  >
                    {c}
                  </button>
                ))}
              </div>
            )}
            {topic === "storeys" && (
              <small>
                {t(
                  "Count the ground floor as floor 1.",
                  "भूतल को पहली मंज़िल गिनें।",
                )}
              </small>
            )}
            {input(
              numeric
                ? t("Or type a number", "या संख्या लिखें")
                : t("Your answer", "आपका जवाब"),
              numeric
                ? t("Type a number", "एक संख्या")
                : topic === "rooms"
                  ? t(
                      "Kitchen on the left, a hall at the back…",
                      "बाईं ओर रसोई, पीछे बैठक…",
                    )
                  : topic === "outside"
                    ? t("A neem tree, a well…", "नीम का पेड़, कुआँ…")
                    : t("On the right", "दाईं ओर"),
              numeric,
            )}
            <button
              className={s.primary}
              disabled={busy || !answer.trim()}
              onClick={() => submit(answer.trim())}
            >
              {topic === "outside"
                ? t("Show me a preview", "पहले देख लें")
                : t("Next question", "अगला सवाल")}
              <ArrowRight size={19} />
            </button>
          </>
        ) : null}
        {(hasDetails || (topic === "rooms" && answer.trim())) && (
          <button
            disabled={busy}
            onClick={() =>
              answer.trim() ? submit(answer.trim(), true) : finish(state)
            }
          >
            <MapPin size={18} />
            {t("Preview now", "अभी झलक देखें")}
          </button>
        )}
        <div className={m.row}>
          {history.length > 0 && (
            <button
              className={m.link}
              disabled={busy}
              onClick={() => {
                update(history.slice(0, -1));
                write("");
              }}
            >
              <ArrowLeft size={18} />
              {t("Go back", "वापस")}
            </button>
          )}
          {topic !== "place" && topic !== "done" && (
            <button
              className={m.link}
              disabled={busy}
              onClick={() => submit("")}
            >
              {t("Skip question", "सवाल छोड़ें")}
            </button>
          )}
        </div>
        <button className={m.link} disabled={busy} onClick={skip}>
          {t("Skip interview", "सीधे घर का विवरण दें")}
          <ArrowRight size={17} />
        </button>
        {topic==="place" && <small className={s.centerHint}>{t("Skip to describe the whole home in your own words.", "पूरा घर एक साथ अपने शब्दों में बताने के लिए यह विकल्प चुनें।")}</small>}
      </div>
    </div>
  );
}
