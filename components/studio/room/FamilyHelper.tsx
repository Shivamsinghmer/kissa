import { useEffect, useRef, useState } from "react";
import { X, Check, BookHeart } from "lucide-react";
import { useApp } from "../../i18n/AppProviders";
import {
  deletionRequest,
  familyChange,
  suggestFamilyChange,
} from "../../../lib/placement/interview";
import type { RoomRemoval } from "../../../lib/placement/removeRoom";
import { familyTargets } from "../../../lib/placement/family";
import { practiceMemories } from "../../../lib/memories/practice";
import { getClient } from "../../../lib/client";
import type { Home } from "../../../lib/placement/home";
import type { EditorRoom, RoomAction } from "../../../lib/placement/sharedRoom";
import { Mithu, useGuide } from "./Mithu";
import s from "./room.module.css";
import m from "./mithu.module.css";

type Change = NonNullable<ReturnType<typeof familyChange>>;
type Decision = {
  device: boolean;
  change: Change;
  revision: number;
  story: string;
  requestId: string;
};

export function FamilyHelper({
  room,
  roomId,
  local,
  setting,
  activeLevel,
  locked,
  commit,
  previewRemoval,
  visit,
}: {
  room: EditorRoom;
  roomId: string;
  local: boolean;
  setting: Home["setting"];
  activeLevel: number;
  locked: boolean;
  commit: (action: RoomAction) => Promise<EditorRoom>;
  previewRemoval: (edit: RoomRemoval) => void;
  visit: (section: number, upper: boolean, id?: string) => void;
}) {
  const { api } = useApp();
  const { ask, answer, reset, warn, unavailable, t, input, lang, busy, ai } =
    useGuide(roomId, local);
  const [open, setOpen] = useState(false);
  const modal = useRef<HTMLDialogElement>(null);
  const [decision, review] = useState<Decision>();
  const [unsent, keepUnsent] = useState<{ roomId: string; text: string }>();
  const [saving, save] = useState(false);
  const [failed, fail] = useState("");
  const [saved, setSaved] = useState(false);
  const inFlight = useRef(false);
  const generation = useRef(0);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  async function suggest() {
    if (!answer.trim() || busy || locked) return;
    const original = answer.trim();
    const request = ++generation.current;
    if (
      /^(?:please )?(?:delete|remove)\b|हटा(?:ओ|एँ| दो| दें)[.।!]?$/i.test(
        original,
      )
    ) {
      if (!local && room.removalVersion !== 1) {
        warn(
          t(
            "Room deletion is unavailable in this home.",
            "इस घर में अभी कमरा नहीं हटा सकते।",
          ),
        );
        return;
      }
      const edit = deletionRequest(room.objects, original);
      if (!edit) {
        warn(
          t(
            "Choose one room using Delete a room on its floor.",
            "उस मंज़िल पर कमरा हटाएँ से एक कमरा चुनें।",
          ),
        );
        return;
      }
      close();
      visit(edit.section, edit.upper);
      previewRemoval(edit);
      return;
    }
    try {
      const suggestion = await suggestFamilyChange(
        room,
        original,
        lang,
        activeLevel,
        () => ask({ topic: "change", setting, level: activeLevel }, original),
      );
      if (!alive.current || request !== generation.current) return;
      if (!suggestion) {
        warn(
          t(
            "Try one change, such as “Add a puja room upstairs”. If the room exists, name the object to add.",
            "एक बदलाव बताइए, जैसे “ऊपर पूजा घर बनाओ”। कमरा पहले से है तो उसमें रखने की चीज़ बताइए।",
          ),
        );
        return;
      }
      review({
        ...suggestion,
        revision: room.revision,
        requestId: crypto.randomUUID(),
      });
      fail("");
    } catch (error) {
      if (alive.current && request === generation.current)
        warn(
          error instanceof DOMException && error.name === "NotAllowedError"
            ? t(
                "Check your sign-in and room access.",
                "साइन इन और कमरे की अनुमति जाँचें।",
              )
            : unavailable,
        );
    }
  }
  function close() {
    if (inFlight.current) return;
    generation.current++;
    modal.current?.close();
    review(undefined);
    fail("");
    reset();
    setOpen(false);
  }
  async function approve() {
    if (
      !decision ||
      inFlight.current ||
      locked ||
      room.revision !== decision.revision
    )
      return;
    const { change, story, requestId } = decision;
    inFlight.current = true;
    save(true);
    fail("");
    let placed = !change.draft;
    try {
      const confirmed = change.draft
        ? await commit({ type: "approveDraft", draft: change.draft })
        : room;
      if (!alive.current) return;
      // commitRoom verifies the exact ordered scene, including the server UUIDs.
      const target = change.targetId
        ? familyTargets(confirmed.objects).find(
            (item) => item.id === change.targetId,
          )
        : confirmed.objects[change.index];
      if (!target || !confirmed.canEdit) throw Error();
      placed = true;
      if (story.trim()) {
        // On a retry only submit this same story, never propose a second piece.
        review({
          ...decision,
          revision: confirmed.revision,
          change: { ...change, targetId: target.id, draft: null, added: [] },
        });
        const client = local
          ? practiceMemories(roomId, target.id, api.client)
          : getClient("live");
        if (!client.addStory) throw Error();
        const receipt = await client.addStory(roomId, target.id, {
          text: story.trim(),
          requestId,
          language: lang,
        });
        if (receipt.objectId !== target.id || receipt.roomId !== roomId)
          throw Error();
      }
      if (!alive.current) return;
      modal.current?.close();
      reset();
      setOpen(false);
      review(undefined);
      setSaved(true);
      visit(
        change.section,
        change.level === 2,
        story.trim() ? target.id : undefined,
      );
    } catch {
      if (!placed && story.trim()) keepUnsent({ roomId, text: story.trim() });
      fail(
        placed
          ? t(
              "The object is saved. Retry to confirm the story.",
              "चीज़ सहेजी गई। कहानी के लिए फिर कोशिश करें।",
            )
          : t(
              "I couldn’t confirm the layout. Close and check the latest room.",
              "नक्शे की पुष्टि नहीं हुई। बंद करके नया कमरा देखें।",
            ),
      );
    } finally {
      inFlight.current = false;
      save(false);
    }
  }
  const changed = locked || (decision && decision.revision !== room.revision);
  return (
    <>
      {!locked && (
        <button
          className={m.launch}
          aria-haspopup="dialog"
          onClick={() => {
            setSaved(false);
            setOpen(true);
            modal.current?.showModal();
          }}
        >
          <Mithu size={50} />
          {t("Ask Mithu", "मिट्ठू से पूछें")}
        </button>
      )}
      {saved && !locked && (
        <p className={m.receipt} role="status">
          {t("Change saved", "बदलाव सहेजा गया")}
          <button
            aria-label={t("Close", "बंद करें")}
            onClick={() => setSaved(false)}
          >
            <X size={16} />
          </button>
        </p>
      )}
      <dialog
        className={m.dialog}
        ref={modal}
        aria-labelledby="mithu-title"
        onCancel={(e) => {
          e.preventDefault();
          close();
        }}
      >
        <div className={m.identity}>
          <Mithu
            size={74}
            mood={busy ? "listening" : decision ? "happy" : "idle"}
          />
          <strong>{t("Mithu", "मिट्ठू")}</strong>
          <button
            disabled={saving}
            aria-label={t("Close", "बंद करें")}
            onClick={close}
          >
            <X size={20} />
          </button>
        </div>
        <div
          key={decision ? "decision" : "request"}
          className={m.step + " t-panel-slide"}
          data-welcome
          data-open="true"
        >
          <h2 id="mithu-title" aria-live="polite">
            {decision
              ? t("Does this look right?", "क्या यह सही है?")
              : t("What would you like to change?", "क्या बदलना चाहेंगे?")}
          </h2>
          {decision ? (
            <>
              <p>
                {decision.change.added.length
                  ? t("Add to the home", "घर में जोड़ें")
                  : t("Attach to", "इससे जोड़ें")}
              </p>
              <strong>
                {decision.change.added.join(" + ") || decision.change.label}
              </strong>
              {decision.device && !local && (
                <small>
                  {t(
                    "Preview prepared on this device.",
                    "झलक इस डिवाइस पर बनी है।",
                  )}
                </small>
              )}
              <label className={m.field}>
                <BookHeart size={18} />{" "}
                {t(
                  "Story for this object (optional)",
                  "इस चीज़ की कहानी (वैकल्पिक)",
                )}
                <textarea
                  rows={3}
                  dir="auto"
                  maxLength={2000}
                  value={decision.story}
                  disabled={saving || !!failed}
                  onChange={(e) =>
                    review({ ...decision, story: e.target.value })
                  }
                />
              </label>
              <small>
                {local
                  ? t("This browser only", "सिर्फ़ इस ब्राउज़र में")
                  : t(
                      "Approving shares this change and story with room members.",
                      "मंज़ूरी पर बदलाव और कहानी कमरे के सदस्यों को दिखेंगे।",
                    )}
              </small>
              {failed && <p role="alert">{failed}</p>}
              <div className={m.row}>
                <button
                  disabled={saving}
                  onClick={() => {
                    if (failed) close();
                    else review(undefined);
                  }}
                >
                  {failed ? t("Close", "बंद करें") : t("Deny", "मंज़ूर नहीं")}
                </button>
                <button
                  className={s.primary}
                  disabled={
                    saving ||
                    !!changed ||
                    (!decision.change.draft && !decision.story.trim())
                  }
                  onClick={approve}
                >
                  <Check size={18} />
                  {saving
                    ? "…"
                    : failed
                      ? t("Retry", "फिर कोशिश करें")
                      : t("Approve", "मंज़ूर करें")}
                </button>
              </div>
            </>
          ) : (
            <>
              <p>
                {t(
                  "Tell me where it belongs and why you remember it.",
                  "बताइए यह कहाँ था और आपको क्यों याद है।",
                )}
              </p>
              {unsent?.roomId === roomId && (
                <div>
                  <label className={m.field}>
                    {t(
                      "Unsent story · Copy it before leaving this room",
                      "कहानी नहीं भेजी गई · जाने से पहले इसे कॉपी करें",
                    )}
                    <textarea
                      readOnly
                      rows={3}
                      value={unsent.text}
                      dir="auto"
                    />
                  </label>
                  <button onClick={() => keepUnsent(undefined)}>
                    {t("Dismiss unsent story", "अनभेजी कहानी हटाएँ")}
                  </button>
                </div>
              )}
              {open &&
                input(
                  t("Your change and story", "आपका बदलाव और कहानी"),
                  t(
                    "Put a kite in the third floor storeroom because we flew it every afternoon.",
                    "तीसरी मंज़िल के स्टोर रूम में पतंग रखो क्योंकि हम रोज़ दोपहर में उड़ाते थे।",
                  ),
                )}
              <button
                className={s.primary}
                disabled={busy || locked || !answer.trim()}
                onClick={suggest}
              >
                {t("Review suggestion", "सुझाव देखें")}
              </button>
              <small>
                {ai
                  ? "Sarvam 105B"
                  : t("This browser only", "सिर्फ़ इस ब्राउज़र में")}
              </small>
            </>
          )}
          {!saving && changed && (
            <p role="alert">
              {t(
                "The room changed. Please review again.",
                "कमरा बदल गया है। फिर से जाँचें।",
              )}
            </p>
          )}
        </div>
      </dialog>
    </>
  );
}
