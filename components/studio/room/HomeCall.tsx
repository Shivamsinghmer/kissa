import { useEffect, useEffectEvent, useRef, useState } from "react";
import type { VoiceConfig } from "../../../lib/memoryTools";
import type { SpokenLanguage } from "../../../lib/languages";
import { accessToken } from "../../../lib/client/kissa";
import {
  conversationPlan,
  collectAnswer,
  type ConversationPlan,
  type Exchange,
} from "../../../lib/placement/guideTurn";
import {
  localCallPlan,
  spokenEdit,
  type HouseEdit,
} from "../../../lib/placement/interview";
import { Interview } from "../Interview";
import { roomText } from "../roomText";
import { Mithu } from "./Mithu";
import m from "./mithu.module.css";
import s from "./room.module.css";

export function HomeCall({
  voice,
  language,
  roomId,
  draw,
  review,
  leave,
}: {
  voice: VoiceConfig;
  language: SpokenLanguage;
  roomId: string;
  draw: (
    edit: HouseEdit | undefined,
    level: number,
    setting: "city" | "village" | null,
  ) => boolean;
  review: () => void;
  leave: () => void;
}) {
  const t = (a: string, b: string) => roomText(language, a, b);
  const [consent, allow] = useState(false);
  const [active, setActive] = useState(false);
  const [talking, speak] = useState(false);
  const [question, ask] = useState("");
  const latest = useRef("");
  const [turns, record] = useState<Exchange[]>([]);
  const [summary, setSummary] = useState<ConversationPlan>();
  const [corrections, editAnswers] = useState<ConversationPlan>();
  const [editProblem, setEditProblem] = useState(false);
  const started = !!summary || turns.length > 0;
  const title = (n: number) =>
    n === 1
      ? t("Ground floor", "भूतल")
      : n === 2
        ? t("Upper floor", "ऊपरी मंज़िल")
        : t("Floor ", "मंज़िल ") + n;
  const [focusFloor, setFocusFloor] = useState(1);
  function changeSummary() {
    const next = summary ?? {
      levels: [],
      setting: null,
      floors: null,
      focus: null,
      outside: "",
    };
    const levels = [...next.levels];
    for (let level = 1; level <= Math.min(next.floors ?? 1, 10); level++)
      if (!levels.some((row) => row.level === level))
        levels.push({ level, rooms: "" });
    setEditProblem(false);
    editAnswers({ ...next, levels: levels.sort((a, b) => a.level - b.level) });
  }
  function applySummary() {
    if (!corrections) return;
    const plan = {
      ...corrections,
      levels: corrections.levels.filter((r) => r.rooms.trim()),
    };
    const edit = spokenEdit(plan, language);
    const level =
      plan.levels.find((r) => r.level === focusFloor)?.level ??
      plan.levels[0]?.level ??
      1;
    if (!edit || !draw(edit, level, plan.setting)) {
      setEditProblem(true);
      return;
    }
    setFocusFloor(level);
    setSummary(plan);
    record([]);
    hasPreview.current = true;
    show("ready");
    editAnswers(undefined);
  }
  const [status, show] = useState<
    "waiting" | "updating" | "ready" | "local" | "failed"
  >("waiting");
  const [retry, repeat] = useState(0);
  const [problem, explain] = useState<
    "service" | "clarify" | "fit" | "session" | "length" | "busy"
  >("service");
  const hasPreview = useRef(false);
  const update = useEffectEvent(draw);
  function turn(role: "bot" | "user", text: string) {
    if (role === "bot") {
      latest.current = text;
      ask(text);
      return;
    }
    const next = { question: latest.current, answer: text };
    record((previous) => [...collectAnswer(previous, next)]);
    show("updating");
  }
  useEffect(() => {
    if (!consent || !turns.length) return;
    const job = new AbortController();
    const { signal } = job;
    // Keep voice streaming independently of extraction. A correction supersedes
    // any request still working from a shorter version of this conversation.
    const timer = setTimeout(async () => {
      let issue: typeof problem = "service";
      function render(
        plan: ReturnType<typeof conversationPlan.parse>,
        fallback = false,
      ) {
        const edit = spokenEdit(plan, fallback ? language : "en");
        function remember() {
          setSummary({
            ...plan,
            levels: [...plan.levels].sort((a, b) => a.level - b.level),
          });
          record([]);
        }
        if (!edit) {
          if (
            !hasPreview.current &&
            !plan.levels.length &&
            !plan.outside &&
            !fallback
          ) {
            update(undefined, 1, plan.setting);
            remember();
            show("waiting");
            return true;
          }
          if (!fallback) issue = "clarify";
          return false;
        }
        const focus =
          plan.levels.find((l) => l.level === plan.focus)?.level ??
          plan.levels.at(-1)?.level ??
          1;
        if (!update(edit, focus, plan.setting)) {
          issue = "fit";
          return false;
        }
        remember();
        setFocusFloor(focus);
        hasPreview.current = true;
        show(fallback ? "local" : "ready");
        return true;
      }
      try {
        const token = await accessToken();
        const response = await fetch("/api/rooms/" + roomId + "/guide", {
          method: "POST",
          signal,
          headers: {
            "Content-Type": "application/json",
            Authorization: "Bearer " + token,
          },
          body: JSON.stringify({
            topic: "conversation",
            consent: true,
            language,
            previous: summary,
            turns,
          }),
        });
        if (!response.ok) {
          issue =
            response.status === 429
              ? "busy"
              : response.status === 401 || response.status === 403
                ? "session"
                : response.status === 422
                  ? "clarify"
                  : response.status === 400 || response.status === 413
                    ? "length"
                    : "service";
          throw Error();
        }
        const plan = conversationPlan.parse(await response.json());
        signal.throwIfAborted();
        // A valid but empty model response must not consume a room answer.
        if (!plan.levels.length && !hasPreview.current) {
          const local = localCallPlan(turns, language);
          if (
            local.levels.length &&
            render(
              {
                ...local,
                setting:
                  local.setting ?? plan.setting ?? summary?.setting ?? null,
                floors: plan.floors ?? summary?.floors ?? null,
                people: plan.people ?? summary?.people,
                outside: local.outside || plan.outside,
              },
              true,
            )
          )
            return;
        }
        if (render(plan)) return;
      } catch {
        if (signal.aborted) return;
      }
      if (signal.aborted) return;
      // Avoid replaying old corrections on top of a previously valid plan.
      // The fallback is for a first usable sketch only, never an automatic save.
      if (!hasPreview.current && issue !== "session" && issue !== "length") {
        const local = localCallPlan(turns, language);
        if (
          render(
            {
              ...local,
              setting: local.setting ?? summary?.setting ?? null,
              floors: summary?.floors ?? null,
              people: summary?.people,
            },
            true,
          )
        )
          return;
      }
      explain(issue);
      show("failed");
    }, 550);
    return () => {
      clearTimeout(timer);
      job.abort();
    };
  }, [turns, roomId, language, retry, consent, summary]);
  return (
    <div
      className={m.interview + " t-panel-slide"}
      data-welcome
      data-open="true"
    >
      <div className={m.identity}>
        <Mithu
          size={96}
          mood={
            talking
              ? "talking"
              : active
                ? "listening"
                : status === "ready"
                  ? "happy"
                  : "idle"
          }
        />
        <div>
          <strong>{t("Mithu", "मिट्ठू")}</strong>
          <small>
            {active
              ? talking
                ? t("Speaking…", "बोल रहा हूँ…")
                : t("I’m listening", "मैं सुन रहा हूँ")
              : t("Your AI home guide", "आपके घर का AI साथी")}
          </small>
        </div>
      </div>
      <div className={m.step}>
        {active ? (
          <div className={m.bubbles} aria-live="polite">
            {turns.length > 0 && (
              <p data-person="user" dir="auto">
                {turns.at(-1)?.answer}
              </p>
            )}
            {question && question !== turns.at(-1)?.question && (
              <p dir="auto">{question}</p>
            )}
          </div>
        ) : (
          !started && (
            <p>
              {t(
                "Tell me about your home. I’ll ask questions and sketch the rooms as we talk. You can stop at any time.",
                "अपने घर की बात बताइए। मैं सवाल पूछूँगा और साथ ही नक्शा बनाऊँगा। जब चाहें रुकें।",
              )}
            </p>
          )
        )}
        {!active && !started && (
          <label className={s.permission}>
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => {
                allow(e.target.checked);
                if (turns.length) show("updating");
              }}
            />
            {t(
              "Let Sarvam process this call and my answers to draw the home. Sarvam may retain the call.",
              "घर का नक्शा बनाने के लिए Sarvam को आवाज़ और जवाब भेजने दें। Sarvam बातचीत रख सकता है।",
            )}
          </label>
        )}
        <div className={m.controls} hidden={!active && started}>
          <Interview
            voice={voice}
            consent={consent}
            home={{ language, turn, active: setActive, speaking: speak }}
          />
        </div>
        {summary && !corrections && (
          <section
            className={m.summary}
            aria-label={t("Your home so far", "आपका घर अब तक")}
          >
            <strong>{t("Your home so far", "आपका घर अब तक")}</strong>
            <p>
              {[
                summary.setting === "city"
                  ? t("City", "शहर")
                  : summary.setting === "village"
                    ? t("Village", "गाँव")
                    : "",
                summary.people && summary.people + t(" people", " लोग"),
                summary.floors &&
                  summary.floors +
                    t(summary.floors === 1 ? " floor" : " floors", " मंज़िल"),
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
            {summary.levels.map((row) => (
              <div key={row.level}>
                <b>{title(row.level)}</b>
                <span dir="auto">{row.rooms}</span>
              </div>
            ))}
            {!!summary.outside && (
              <div>
                <b>{t("Outside", "बाहर")}</b>
                <span dir="auto">{summary.outside}</span>
              </div>
            )}
          </section>
        )}
        {consent && started && !corrections && (
          <div role="status" className={m.live}>
            {status === "waiting" ? (
              t(
                "Tell me about a room or the yard to see it here.",
                "कोई कमरा या आँगन बताइए।",
              )
            ) : status === "ready" ? (
              t(
                "Preview updated · Only you can see it",
                "झलक बदली · सिर्फ़ आपको दिखती है",
              )
            ) : status === "updating" ? (
              t("Updating your preview…", "झलक बन रही है…")
            ) : (
              <>
                {status === "local"
                  ? t(
                      "I made a rough sketch on this device. Check every floor before sharing.",
                      "इस डिवाइस पर एक अंदाज़ा बनाया है। साझा करने से पहले हर मंज़िल जाँचें।",
                    )
                  : problem === "busy"
                    ? t(
                        "Please wait a minute, then try again.",
                        "एक मिनट रुककर फिर कोशिश करें।",
                      )
                    : problem === "session"
                      ? t(
                          "Check your sign-in and room access.",
                          "साइन इन और कमरे की अनुमति जाँचें।",
                        )
                      : problem === "length"
                        ? t(
                            "The interview is too long. Shorten your answers or start again.",
                            "बातचीत लंबी है। जवाब छोटे करें या फिर शुरू करें।",
                          )
                        : problem === "fit"
                          ? t(
                              "Some items did not fit. Try one room at a time.",
                              "कुछ चीज़ें नहीं समाईं। एक बार में एक कमरा बताएँ।",
                            )
                          : problem === "clarify"
                            ? t(
                                "Please name the floor and a room, for example, a kitchen on the ground floor.",
                                "मंज़िल और कमरा बताइए, जैसे भूतल पर रसोई।",
                              )
                            : t(
                                "The drawing service didn’t respond. Your answers are still here.",
                                "नक्शा सेवा से जवाब नहीं मिला। आपके जवाब यहाँ हैं।",
                              )}{" "}
                {status === "failed" &&
                  hasPreview.current &&
                  t(
                    "Your earlier sketch is still visible. The latest answer isn't included. ",
                    "पहली झलक दिख रही है। आखिरी जवाब नहीं जुड़ा। ",
                  )}
                {status === "failed" &&
                  (problem === "service" || problem === "clarify") && (
                    <button
                      onClick={() => {
                        show("updating");
                        repeat((n) => n + 1);
                      }}
                    >
                      {t("Try again", "फिर कोशिश करें")}
                    </button>
                  )}
              </>
            )}
          </div>
        )}
        {!active && started && (
          <>
            {corrections ? (
              <>
                <label className={m.field}>
                  {t("Where was your home?", "आपका घर कहाँ था?")}
                  <select
                    value={corrections.setting ?? ""}
                    onChange={(e) =>
                      editAnswers({
                        ...corrections,
                        setting:
                          e.target.value === "village" ? "village" : "city",
                      })
                    }
                  >
                    <option disabled value="">
                      {t("Choose a place", "जगह चुनें")}
                    </option>
                    <option value="village">{t("Village", "गाँव")}</option>
                    <option value="city">{t("City", "शहर")}</option>
                  </select>
                </label>
                <label className={m.field}>
                  {t("People (optional)", "लोग (वैकल्पिक)")}
                  <input
                    type="number"
                    min="1"
                    max="999"
                    value={corrections.people ?? ""}
                    onChange={(e) =>
                      editAnswers({
                        ...corrections,
                        people: e.target.value
                          ? Math.min(
                              999,
                              Math.max(1, Math.trunc(Number(e.target.value))),
                            )
                          : null,
                      })
                    }
                  />
                </label>
                {corrections.levels.map(({ level, rooms }) => (
                  <label key={level} className={m.field}>
                    {title(level)}
                    <textarea
                      dir="auto"
                      rows={2}
                      maxLength={1200}
                      value={rooms}
                      placeholder={t(
                        "For example, kitchen on the left",
                        "जैसे, बाईं ओर रसोई",
                      )}
                      onChange={(e) => {
                        setFocusFloor(level);
                        editAnswers({
                          ...corrections,
                          levels: corrections.levels.map((row) =>
                            row.level === level
                              ? { level, rooms: e.target.value }
                              : row,
                          ),
                        });
                      }}
                    />
                  </label>
                ))}
                <button
                  onClick={() => {
                    const level = (corrections.levels.at(-1)?.level ?? 0) + 1;
                    editAnswers({
                      ...corrections,
                      floors: Math.max(level, corrections.floors ?? 0),
                      levels: [...corrections.levels, { level, rooms: "" }],
                    });
                  }}
                  disabled={(corrections.levels.at(-1)?.level ?? 0) >= 999}
                >
                  {t("Add a floor", "मंज़िल जोड़ें")}
                </button>
                <label className={m.field}>
                  {t("Outside", "बाहर")}
                  <textarea
                    dir="auto"
                    rows={2}
                    maxLength={1200}
                    value={corrections.outside}
                    onChange={(e) =>
                      editAnswers({ ...corrections, outside: e.target.value })
                    }
                  />
                </label>
                {editProblem && (
                  <p role="alert">
                    {t(
                      "Name a room or an outdoor object to draw.",
                      "एक कमरा या बाहर की चीज़ बताइए।",
                    )}
                  </p>
                )}
                <button className={s.primary} onClick={applySummary}>
                  {t("Update preview", "झलक बदलें")}
                </button>
                <button onClick={() => editAnswers(undefined)}>
                  {t("Cancel", "रद्द करें")}
                </button>
              </>
            ) : (
              <>
                <button
                  disabled={
                    status === "updating" ||
                    (status === "failed" && problem === "session")
                  }
                  onClick={changeSummary}
                >
                  {t("Edit summary", "सारांश बदलें")}
                </button>
                <button
                  className={s.primary}
                  disabled={
                    !consent ||
                    (status !== "ready" &&
                      status !== "local" &&
                      !(
                        status === "failed" &&
                        hasPreview.current &&
                        problem !== "session"
                      ))
                  }
                  onClick={review}
                >
                  {status === "failed" && hasPreview.current
                    ? t("Review earlier sketch", "पहली झलक देखें")
                    : t("Review this home", "घर देख लें")}
                </button>
              </>
            )}
          </>
        )}
        <button className={m.link} onClick={leave}>
          {started || active
            ? t("Discard and go back", "बदलाव हटाकर वापस जाएँ")
            : t("Answer one at a time", "एक-एक जवाब दें")}
        </button>
      </div>
    </div>
  );
}
