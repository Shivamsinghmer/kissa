import { useEffect, useRef, useState } from "react";
import type { Language } from "../../../lib/languages";
import { X } from "lucide-react";
import {
  type Home,
  describeHome,
  firstFloor,
  roomType,
  rooms,
  wings,
} from "../../../lib/placement/home";
import { commandText, useStoryLanguage } from "../StoryLanguage";
import { Voice } from "./Voice";
import ui from "./walk.module.css";

export function Builder({
  draft,
  reserved = {},
  needsUpper = false,
  upstairs,
  setUpstairs,
  update,
  keep,
  close,
  hi,
  live,
}: {
  draft: Home;
  reserved?: Partial<Record<(typeof wings)[number], string>>;
  needsUpper?: boolean;
  upstairs: boolean;
  setUpstairs: (value: boolean) => void;
  update: (home: Home) => void;
  keep: () => void;
  close: () => void;
  hi: boolean;
  live: boolean;
}) {
  const { lang, copy, sample, auto } = useStoryLanguage();
  const [detected, heard] = useState<Language>();
  const pending = useRef<AbortController | null>(null);
  useEffect(() => () => pending.current?.abort(), []);
  function discard() {
    pending.current?.abort();
    close();
  }
  const [busy, wait] = useState(false);
  const [text, write] = useState(""),
    [miss, failed] = useState(false);
  const labels = hi
    ? { left: "बाएँ", right: "दाएँ", back: "पीछे" }
    : {
        left: copy?.wingLeft ?? "Left wing",
        right: copy?.wingRight ?? "Right wing",
        back: copy?.wingRear ?? "Rear wing",
      };
  return (
    <section
      className={ui.builder}
      aria-label={hi ? "घर का नक्शा" : (copy?.planTitle ?? "House plan")}
    >
      <div className={ui.row}>
        <strong>{hi ? "घर का नक्शा" : (copy?.planTitle ?? "House plan")}</strong>
        <button aria-label={hi ? "हटाएँ" : "Discard plan"} onClick={discard}>
          <X />
        </button>
      </div>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (busy) return;
          const job = new AbortController();
          pending.current = job;
          wait(true);
          let command;
          try {
            command = await commandText(text, auto && detected ? detected : lang, live, job.signal);
            if (job.signal.aborted) return;
          } catch {
            if (!job.signal.aborted) failed(true);
            return;
          } finally {
            if (!job.signal.aborted) wait(false);
          }
          const home = describeHome(command, draft, upstairs);
          failed(!home || (needsUpper && !home.upper));
          if (home && (!needsUpper || home.upper)) {
            update(home);
            setUpstairs(
              !!home.upper &&
                (/upstairs|upper|floor|store?y|ऊपर|मंज़?िल/i.test(command) ||
                  upstairs),
            );
          }
        }}
      >
        <textarea
          dir="auto"
          disabled={busy}
          aria-label={
            hi ? "घर का वर्णन" : (copy?.describe ?? "Describe your house")
          }
          placeholder={
            hi
              ? "नीला घर, दाईं तरफ रसोई"
              : copy
                ? sample[2]
                : "Two storeys, kitchen on the left, bedroom upstairs"
          }
          value={text}
          onChange={(e) => { heard(undefined); write(e.target.value); }}
          maxLength={450}
        />
        <div className={ui.row}>
          {live && !busy && <Voice hi={hi} onText={(value, language) => { heard(language); write(value); }} />}
          <button type="submit" disabled={busy || !text.trim()}>
            {hi ? "नक्शा दिखाएँ" : (copy?.previewHouse ?? "Preview description")}
          </button>
        </div>
        <small>
          {miss
            ? hi
              ? "नीचे विकल्प चुनें।"
              : (copy?.missing ?? "No matching change. Try the choices below.")
            : hi
              ? "गाँव या शहर, रंग और कमरों की दिशा बताएँ।"
              : (copy?.hintRooms ??
                "Specify village or city, colour and room directions.")}{" "}
          {live &&
            (hi ? "आवाज़ Sarvam को भेजी जाएगी।" : "Mic sends audio to Sarvam.")}
        </small>
      </form>
      <label>
        {hi ? "इलाका" : (copy?.setting ?? "Setting")}
        <select disabled={busy}
          value={draft.setting}
          onChange={(e) =>
            update({ ...draft, setting: e.target.value as Home["setting"] })
          }
        >
          <option value="village">
            {hi ? "गाँव" : (copy?.placeVillage ?? "Village")}
          </option>
          <option value="city">
            {hi ? "शहर" : (copy?.placeCity ?? "City")}
          </option>
        </select>
      </label>
      <label>
        {hi ? "रंग" : (copy?.exterior ?? "Exterior")}
        <select disabled={busy}
          value={draft.finish}
          onChange={(e) =>
            update({ ...draft, finish: e.target.value as Home["finish"] })
          }
        >
          <option value="ochre">
            {hi ? "पीला" : (copy?.ochre ?? "Ochre")}
          </option>
          <option value="rose">{hi ? "गुलाबी" : (copy?.rose ?? "Rose")}</option>
          <option value="blue">{hi ? "नीला" : (copy?.blue ?? "Blue")}</option>
        </select>
      </label>
      <label>
        {hi ? "मंज़िलें" : (copy?.storeys ?? "Storeys")}
        <select disabled={busy}
          value={draft.upper ? 2 : 1}
          onChange={(e) => {
            const next = { ...draft };
            if (e.target.value === "2") next.upper = { ...firstFloor };
            else delete next.upper;
            update(next);
            setUpstairs(!!next.upper);
          }}
        >
          <option value="1" disabled={needsUpper}>
            {hi ? "केवल नीचे" : (copy?.only ?? "Ground only")}
          </option>
          <option value="2">
            {hi ? "दो मंज़िलें" : (copy?.two ?? "Two storeys")}
          </option>
        </select>
      </label>
      {draft.upper && (
        <div className={ui.row}>
          <button disabled={busy} aria-pressed={!upstairs} onClick={() => setUpstairs(false)}>
            {hi ? "भूतल" : (copy?.ground ?? "Ground floor")}
          </button>
          <button disabled={busy} aria-pressed={upstairs} onClick={() => setUpstairs(true)}>
            {hi ? "पहली मंज़िल" : (copy?.upper ?? "Upstairs")}
          </button>
        </div>
      )}
      {wings.map((side) => (
        <label key={side}>
          {labels[side]}
          {reserved[side] ? <strong>{reserved[side]}</strong> : <select disabled={busy}
            value={(upstairs && draft.upper ? draft.upper : draft)[side]}
            onChange={(e) =>
              update(
                upstairs && draft.upper
                  ? {
                      ...draft,
                      upper: { ...draft.upper, [side]: e.target.value },
                    }
                  : { ...draft, [side]: e.target.value },
              )
            }
          >
            {roomType.options.map((room) => (
              <option key={room} value={room}>
                {copy && room === "none"
                  ? copy.wall
                  : room !== "none" && copy
                    ? copy[room]
                    : rooms[room][hi ? 1 : 0]}
              </option>
            ))}
          </select>}
        </label>
      ))}
      <div className={ui.row}>
        <button onClick={discard}>
          {hi ? "हटाएँ" : (copy?.cancel ?? "Discard")}
        </button>
        <button className={ui.green} disabled={busy} onClick={keep}>
          {hi ? "घर रखें" : (copy?.house ?? "Keep house")}
        </button>
      </div>
    </section>
  );
}
