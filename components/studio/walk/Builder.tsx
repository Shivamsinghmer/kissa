import { useState } from "react";
import { X } from "lucide-react";
import {
  type Home,
  describeHome,
  roomType,
  rooms,
  wings,
} from "../../../lib/placement/home";
import { Voice } from "./Voice";
import ui from "./walk.module.css";

export function Builder({
  draft,
  update,
  keep,
  close,
  hi,
  live,
}: {
  draft: Home;
  update: (home: Home) => void;
  keep: () => void;
  close: () => void;
  hi: boolean;
  live: boolean;
}) {
  const [text, write] = useState(""),
    [miss, failed] = useState(false);
  const labels = hi
    ? { left: "बाएँ", right: "दाएँ", back: "पीछे" }
    : { left: "Left wing", right: "Right wing", back: "Rear wing" };
  return (
    <section
      className={ui.builder}
      aria-label={hi ? "घर का नक्शा" : "House plan"}
    >
      <div className={ui.row}>
        <strong>{hi ? "घर का नक्शा" : "House plan"}</strong>
        <button aria-label={hi ? "हटाएँ" : "Discard plan"} onClick={close}>
          <X />
        </button>
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const home = describeHome(text, draft);
          failed(!home);
          if (home) update(home);
        }}
      >
        <textarea
          aria-label={hi ? "घर का वर्णन" : "Describe your house"}
          placeholder={
            hi ? "नीला घर, दाईं तरफ रसोई" : "Blue house, kitchen on the right"
          }
          value={text}
          onChange={(e) => write(e.target.value)}
          maxLength={450}
        />
        <div className={ui.row}>
          {live && <Voice hi={hi} onText={write} />}
          <button type="submit" disabled={!text.trim()}>
            {hi ? "नक्शा दिखाएँ" : "Preview description"}
          </button>
        </div>
        <small>
          {miss
            ? hi
              ? "नीचे विकल्प चुनें।"
              : "No matching change. Try the choices below."
            : hi
              ? "गाँव या शहर, रंग और कमरों की दिशा बताएँ।"
              : "Specify village or city, colour and room directions."}{" "}
          {live &&
            (hi ? "आवाज़ Sarvam को भेजी जाएगी।" : "Mic sends audio to Sarvam.")}
        </small>
      </form>
      <label>
        {hi ? "इलाका" : "Setting"}
        <select
          value={draft.setting}
          onChange={(e) =>
            update({ ...draft, setting: e.target.value as Home["setting"] })
          }
        >
          <option value="village">{hi ? "गाँव" : "Village"}</option>
          <option value="city">{hi ? "शहर" : "City"}</option>
        </select>
      </label>
      <label>
        {hi ? "रंग" : "Exterior"}
        <select
          value={draft.finish}
          onChange={(e) =>
            update({ ...draft, finish: e.target.value as Home["finish"] })
          }
        >
          <option value="ochre">{hi ? "पीला" : "Ochre"}</option>
          <option value="rose">{hi ? "गुलाबी" : "Rose"}</option>
          <option value="blue">{hi ? "नीला" : "Blue"}</option>
        </select>
      </label>
      {wings.map((side) => (
        <label key={side}>
          {labels[side]}
          <select
            value={draft[side]}
            onChange={(e) => update({ ...draft, [side]: e.target.value })}
          >
            {roomType.options.map((room) => (
              <option key={room} value={room}>
                {rooms[room][hi ? 1 : 0]}
              </option>
            ))}
          </select>
        </label>
      ))}
      <div className={ui.row}>
        <button onClick={close}>{hi ? "हटाएँ" : "Discard"}</button>
        <button className={ui.green} onClick={keep}>
          {hi ? "घर रखें" : "Keep house"}
        </button>
      </div>
    </section>
  );
}
