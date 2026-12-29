import { useEffect, useRef, useState } from "react";
import { X, Check, BookHeart, ArrowUp, Pencil } from "lucide-react";
import { useApp } from "../../i18n/AppProviders";
import {
  removalOptions,
  roomReplacement,
  relativeAddition,
  suggestPrompt,
  type PlacementRoom,
  placementRooms,
} from "../../../lib/placement/interview";
import type { RoomRemoval } from "../../../lib/placement/removeRoom";
import { placementTerms } from "../../../lib/placement/placementTerms";
import { featureFor, featureName } from "../../../lib/placement/homeFeatures";
import {
  householdLabel,
  householdModel,
} from "../../../lib/placement/household";
import { familyTargets } from "../../../lib/placement/family";
import { practiceMemories } from "../../../lib/memories/practice";
import { getClient } from "../../../lib/client";
import type { Home } from "../../../lib/placement/home";
import type { EditorRoom, RoomAction } from "../../../lib/placement/sharedRoom";
import { Voice } from "../walk/Voice";
import { Mithu, useGuide } from "./Mithu";
import s from "./room.module.css";
import m from "./mithu.module.css";

type Proposal = NonNullable<Awaited<ReturnType<typeof suggestPrompt>>>;
type Decision = Omit<Proposal, "targets"> & {
  targets: (Proposal["targets"][number] & {
    requestId: string;
    sent?: boolean;
  })[];
  memberId?: string;
  revision: number;
};

export function FamilyHelper({
  room,
  roomId,
  local,
  setting,
  activeLevel,
  selected,
  section,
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
  selected?: string;
  section: number;
  locked: boolean;
  commit: (action: RoomAction) => Promise<EditorRoom>;
  previewRemoval: (edit: RoomRemoval) => void;
  visit: (section: number, upper: boolean, id?: string) => void;
}) {
  const { api, user } = useApp();
  const {
    ask,
    answer,
    reset,
    warn,
    unavailable,
    t,
    lang,
    busy,
    write,
    consent,
    allow,
    error,
    speaking,
    speak,
    thinking,
  } = useGuide(roomId, local);
  const [expanded, expand] = useState(false);
  const prompt = useRef<HTMLTextAreaElement>(null);
  const [revisionStory, setRevisionStory] = useState<{
    request: string;
    text: string;
  }>();
  const [replace, setReplace] = useState(false);
  const modal = useRef<HTMLDialogElement>(null);
  const [decision, review] = useState<Decision>();
  const [unsent, keepUnsent] = useState<{ roomId: string; text: string }>();
  const [saving, save] = useState(false);
  const [reviewHeight, setReviewHeight] = useState<number>();
  const [failed, fail] = useState("");
  const [saved, setSaved] = useState<{
    section: number;
    upper: boolean;
    storyId?: string;
  }>();
  const inFlight = useRef(false);
  const generation = useRef(0);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  useEffect(() => {
    if (decision && !modal.current?.open) modal.current?.showModal();
  }, [decision]);
  const [where, chooseRoom] = useState<{
    text: string;
    revision: number;
    level: number;
    section: number;
    options: PlacementRoom[];
  }>();
  const choosing =
    where &&
    where.text === answer &&
    where.revision === room.revision &&
    where.level === activeLevel &&
    where.section === section
      ? where.options
      : undefined;
  async function suggest(destination?: PlacementRoom) {
    if (!answer.trim() || busy || locked) return;
    warn("");
    const original = answer.trim();
    const replacement = roomReplacement(room.objects,original,activeLevel) ?? relativeAddition(room.objects,original,activeLevel) ?? removalOptions(room.objects,original);
    if (replacement && !replacement.options.length) {
      const name = featureName({kind:replacement.from, upper:false}, lang==="hi");
      warn(t("No matching room on this floor. Check the floor and side.", "इस मंज़िल पर वह कमरा नहीं मिला। मंज़िल और दिशा जाँचें।") + " · " + name + " · " + (replacement.level ?? activeLevel));
      return;
    }
    const rooms = replacement ? {
      options: replacement.options,
      current: replacement.options.length === 1 ? replacement.options[0] : undefined,
    } : placementRooms(
      room,
      original,
      lang,
      activeLevel,
      section,
      selected,
    );
    const chosen = destination ?? rooms?.current;
    if (rooms && !chosen && rooms.options.length) {
      chooseRoom({
        text: answer,
        revision: room.revision,
        level: activeLevel,
        section,
        options: rooms.options,
      });
      expand(true);
      return;
    }
    chooseRoom(undefined);
    const request = ++generation.current;
    if (
      chosen?.swap || /^(?:please )?(?:delete|remove)\b|हटा(?:ओ|एँ| दो| दें)[.।!]?$/i.test(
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
      const edit = chosen?.swap;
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
      const suggestion = await suggestPrompt(
        room,
        original,
        lang,
        activeLevel,
        () => ask({ topic: "change", setting, level: activeLevel }, original),
        chosen,
      );
      if (!alive.current || request !== generation.current) return;
      if (!suggestion) {
        warn(
          t(
            "Name the room and its side or floor. For example, “Add a kite to the left bedroom.”",
            "एक बदलाव बताइए, जैसे “ऊपर पूजा घर बनाओ”। कमरा पहले से है तो उसमें रखने की चीज़ बताइए।",
          ),
        );
        return;
      }
      review({
        ...suggestion,
        revision: room.revision,
        memberId: user?.id,
        story:
          suggestion.targets.length > 0 &&
          revisionStory &&
          (revisionStory.request === original || !suggestion.story.trim())
            ? revisionStory.text
            : suggestion.story,
        targets: suggestion.targets.map(({ index, targetId, label }) => ({
          index,
          targetId,
          label,
          requestId: crypto.randomUUID(),
        })),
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
    expand(false);
    setReplace(false);
    setRevisionStory(undefined);
  }
  async function approve() {
    if (
      !decision ||
      !user ||
      user.id !== decision.memberId ||
      inFlight.current ||
      locked ||
      room.revision !== decision.revision
    )
      return;
    const { change, story } = decision;
    inFlight.current = true;
    save(true);
    fail("");
    let placed = !change.draft;
    // Keep the reviewed summary stable during writes, including retries.
    let retry = decision;
    try {
      const confirmed = change.draft
        ? await commit({ type: "approveDraft", draft: change.draft })
        : room;
      if (!alive.current) return;
      // commitRoom verifies the exact ordered scene, including the server UUIDs.
      const targets = decision.targets.map((target) => {
        const item = target.targetId
          ? familyTargets(confirmed.objects).find(
              (o) => o.id === target.targetId,
            )
          : confirmed.objects[target.index];
        if (!item || !confirmed.canEdit) throw Error();
        return { ...target, targetId: item.id };
      });
      placed = true;
      if (story.trim()) {
        // Save one copy per object. Keep stable keys across lost acknowledgements.
        const pending = {
          ...decision,
          revision: confirmed.revision,
          change: { ...change, draft: null, added: [] },
          targets,
        };
        retry = pending;
        for (const [index, target] of targets.entries()) {
          if (!alive.current || user.id !== decision.memberId) return;
          if (target.sent) continue;
          const client = local
            ? practiceMemories(roomId, target.targetId, api.client)
            : getClient("live");
          if (!client.addStory) throw Error();
          const receipt = await client.addStory(roomId, target.targetId, {
            text: story.trim(),
            requestId: target.requestId,
            ...(!local && { expectedMemberId: decision.memberId }),
            language: lang,
          });
          if (receipt.objectId !== target.targetId || receipt.roomId !== roomId)
            throw Error();
          retry = {
            ...pending,
            targets: targets.map((item, i) => ({
              ...item,
              sent: i <= index || item.sent,
            })),
          };
        }
      }
      if (!alive.current) return;
      modal.current?.close();
      reset();
      setRevisionStory(undefined);
      setReplace(false);
      expand(false);
      review(undefined);
      keepUnsent(undefined);
      const upper = change.level === 2;
      setSaved({
        section: change.section,
        upper,
        storyId: story.trim() ? targets[0]?.targetId : undefined,
      });
      visit(change.section, upper);
    } catch {
      review(retry);
      if (story.trim()) keepUnsent({ roomId, text: story.trim() });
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
  const sameTargets =
    decision &&
    decision.change.added.length === decision.targets.length &&
    decision.targets.every(
      (target, i) => decision.change.added[i] === target.label,
    );
  function editRequest() {
    if (!decision || saving || failed) return;
    modal.current?.close();
    review(undefined);
    setReplace(true);
    expand(true);
    requestAnimationFrame(() => {
      prompt.current?.focus();
      prompt.current?.select();
    });
  }
  const permission = local ? (
    <small className={s.centerHint}>
      {t(
        "The mic sends your voice to Sarvam for typing.",
        "माइक से आपकी आवाज़ लिखने के लिए Sarvam को भेजी जाती है।",
      )}
    </small>
  ) : (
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
        disabled={busy || saving}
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
  );
  function displayLabel(label: string) {
    if (lang === "en") return label;
    return label
      .split(" · ")
      .map((part) => {
        if (part === "left") return t("Left", "बाएँ");
        if (part === "right") return t("Right", "दाएँ");
        if (part === "back") return t("Back", "पीछे");
        const id = householdModel(part);
        const feature = featureFor(part);
        const hi = id
          ? householdLabel("household:" + id, true)
          : feature
            ? featureName(feature, true)
            : part === "Ground"
              ? "भूतल"
              : part === "Upper"
                ? "ऊपरी मंज़िल"
                : undefined;
        return placementTerms[lang]?.[part] ?? t(part, hi ?? part);
      })
      .join(" · ");
  }
  const send = t("Review suggestion", "सुझाव देखें");
  const guide = t("Ask Mithu", "मिट्ठू से पूछें");
  return (
    <>
      {!locked && !decision && (
        <section
          className={m.dock}
          data-mithu-bar
          aria-label={guide}
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget) && !busy)
              expand(false);
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape" && !busy) {
              expand(false);
              prompt.current?.blur();
            }
          }}
        >
          {saved && (
            <p className={m.notice} role="status">
              <span>{t("Change saved", "बदलाव सहेजा गया")}</span>
              {saved.storyId && (
                <button
                  className={m.viewStory}
                  onClick={() =>
                    visit(saved.section, saved.upper, saved.storyId)
                  }
                >
                  {t("Open memories", "यादें पढ़ें")}
                </button>
              )}
              <button
                aria-label={t("Close", "बंद करें")}
                onClick={() => setSaved(undefined)}
              >
                <X size={17} />
              </button>
            </p>
          )}
          {unsent?.roomId === roomId && (
            <div className={m.tips}>
              <label className={m.field}>
                {t(
                  "Unsent story · Copy it before leaving this room",
                  "कहानी नहीं भेजी गई · जाने से पहले इसे कॉपी करें",
                )}
                <textarea readOnly rows={2} value={unsent.text} dir="auto" />
              </label>
              <button onClick={() => keepUnsent(undefined)}>
                {t("Dismiss unsent story", "अनभेजी कहानी हटाएँ")}
              </button>
            </div>
          )}
          {(expanded || busy || error) && (
            <div className={m.tips}>
              <div className={m.notice}>
                {choosing?.[0]?.swap ? (
                  choosing[0].swap.replacement
                    ? t("Which room should I replace?", "कौन सा कमरा बदलूँ?")
                    : t("Which room should I remove?", "कौन सा कमरा हटाऊँ?")
                ) : choosing ? (
                  (placementTerms[lang]?.["Where should I put it?"] ??
                  "Where should I put it?")
                ) : error ? (
                  <span role="alert">{error}</span>
                ) : thinking ? (
                  <span role="status">
                    {t("Preparing your preview…", "झलक बना रहे हैं…")}
                  </span>
                ) : speaking ? (
                  t(
                    "Tap stop when you finish speaking.",
                    "बोलने के बाद रोकें दबाएँ।",
                  )
                ) : replace ? (
                  t(
                    "Type or speak a replacement for your request.",
                    "अपना नया अनुरोध लिखें या बोलें।",
                  )
                ) : (
                  t(
                    "Try “Every evening we played cricket in the courtyard.”",
                    "जैसे “हम हर शाम आँगन में क्रिकेट खेलते थे।”",
                  )
                )}
                {!busy && (
                  <button
                    aria-label={t("Hide tips", "सुझाव छुपाएँ")}
                    onClick={() => {
                      expand(false);
                      chooseRoom(undefined);
                      warn("");
                    }}
                  >
                    <X size={18} />
                  </button>
                )}
              </div>
              {choosing ? (
                <div className={m.destinations}>
                  {choosing.map((place,i) => (
                    <button
                      key={place.level + "-" + place.section + "-" + (place.side ?? "yard")}
                      type="button"
                      onClick={() => void suggest(place)}
                    >
                      {place.side
                        ? (place.swap ? (place.level === 1 ? t("Ground floor","भूतल") : place.level === 2 ? t("Upper floor","ऊपरी मंज़िल") : t("Floor ","मंज़िल ") + place.level) + " · " : "") + displayLabel(place.name) +
                          " · " +
                          {
                            left: t("Left", "बाएँ"),
                            right: t("Right", "दाएँ"),
                            back: t("Back", "पीछे"),
                          }[place.side] + (choosing.some((p,j)=>j!==i && p.side===place.side && p.level===place.level && p.name===place.name) ? " · "+(i+1) : "")
                        : t("Courtyard", "आँगन")}
                    </button>
                  ))}
                </div>
              ) : (
                permission
              )}
            </div>
          )}
          <div className={m.bar} data-recording={speaking}>
            <button
              className={m.avatar}
              aria-label={guide}
              title={guide}
              onClick={() => {
                expand(true);
                prompt.current?.focus();
              }}
            >
              <Mithu size={46} mood={busy ? "listening" : "idle"} />
            </button>
            <textarea
              ref={prompt}
              rows={1}
              dir="auto"
              maxLength={2000}
              aria-label={t("Your change and story", "आपका बदलाव और कहानी")}
              placeholder={t(
                "Ask Mithu to change the room or add a story…",
                "मिट्ठू से कमरा बदलवाएँ या कहानी जोड़ें…",
              )}
              value={answer}
              readOnly={busy}
              onFocus={() => {
                expand(true);
                setSaved(undefined);
              }}
              onChange={(e) => {
                write(e.target.value);
                setReplace(false);
              }}
              onKeyDown={(e) => {
                if (
                  e.key === "Enter" &&
                  !e.shiftKey &&
                  !e.nativeEvent.isComposing
                ) {
                  e.preventDefault();
                  void suggest();
                }
              }}
            />
            <div className={m.mic} onFocus={() => expand(true)}>
              <Voice
                hi={lang === "hi"}
                command
                guided
                uiLanguage={lang}
                disabled={thinking}
                onActive={speak}
                onText={(text) => {
                  const next = replace
                    ? text
                    : [answer, text].filter(Boolean).join(" ");
                  if (next.length > 2000) {
                    warn(
                      t(
                        "Please shorten your request.",
                        "कृपया अपना अनुरोध छोटा करें।",
                      ),
                    );
                    return;
                  }
                  write(next);
                  setReplace(false);
                  expand(true);
                }}
              />
            </div>
            {!speaking && (
              <button
                className={m.send}
                title={send}
                aria-label={send}
                aria-haspopup="dialog"
                disabled={busy || !answer.trim()}
                onClick={() => void suggest()}
              >
                <ArrowUp size={23} />
              </button>
            )}
          </div>
        </section>
      )}
      <dialog
        className={m.dialog}
        ref={modal}
        style={saving ? { height: reviewHeight } : undefined}
        aria-labelledby="mithu-title"
        onCancel={(e) => {
          e.preventDefault();
          close();
        }}
      >
        {decision && (
          <>
            <div className={m.identity}>
              <Mithu size={56} mood={speaking ? "listening" : "happy"} />
              <strong>{t("Mithu", "मिट्ठू")}</strong>
              <button
                disabled={saving}
                aria-label={t("Close", "बंद करें")}
                onClick={close}
              >
                <X size={20} />
              </button>
            </div>
            <div className={m.step}>
              <h2 id="mithu-title">
                {!decision.change.draft && !decision.story.trim()
                  ? t(
                      "Already here. Add a story?",
                      "यह पहले से है। कहानी जोड़ें?",
                    )
                  : t("Does this look right?", "क्या यह सही है?")}
              </h2>
              <div className={m.summary}>
                {decision.change.added.length > 0 && (
                  <div>
                    <p>
                      {decision.courtyard
                        ? t("Add to the courtyard", "आँगन में जोड़ें")
                        : t("Add to the home", "घर में जोड़ें")}
                    </p>
                    <strong>
                      {decision.change.added.map(displayLabel).join(" + ")}
                    </strong>
                    {decision.placement && <>
                      <p>{decision.change.level===1 ? t("Ground floor","भूतल") :
                        decision.change.level===2 ? t("Upper floor","ऊपरी मंज़िल") : t("Floor ","मंज़िल ")+decision.change.level}
                        {" · "}{({left:t("Left","बाएँ"),right:t("Right","दाएँ"),back:t("Back","पीछे")})[decision.placement.direction]}</p>
                      <p>{decision.placement.separate
                        ? t("That area is full. This adds a separate room on the same floor. Open Find a room to visit it.","यहाँ जगह नहीं है। इसी मंज़िल पर अलग कमरा बनेगा। उसे देखने के लिए कमरा खोजें दबाएँ।")
                        : decision.placement.alternative
                          ? t("The back is occupied. Would this position work instead?","पीछे जगह नहीं है। क्या यह जगह ठीक है?")
                          : t("At the back of the house, behind","घर के पिछले हिस्से में, इसके पीछे") + " "+displayLabel(decision.placement.anchor)}</p>
                    </>}
                    {sameTargets && decision.story.trim() && (
                      <p>
                        {decision.targets.length > 1
                          ? t(
                              "Save this story on each object.",
                              "हर चीज़ पर यह कहानी सहेजें।",
                            )
                          : t("Save this story here.", "यहाँ यह कहानी सहेजें।")}
                      </p>
                    )}
                  </div>
                )}
                {!sameTargets &&
                  (!decision.change.added.length || decision.story.trim()) && (
                    <div>
                      <p>{t("Attach story to", "कहानी इससे जोड़ें")}</p>
                      <strong>
                        {decision.targets
                          .map((item) => displayLabel(item.label))
                          .join(" + ")}
                      </strong>
                    </div>
                  )}
                {decision.device && !local && (
                  <small>
                    {t(
                      "Preview prepared on this device.",
                      "झलक इस डिवाइस पर बनी है।",
                    )}
                  </small>
                )}
              </div>
              {decision.targets.length > 0 && (
                <label className={m.field}>
                  <BookHeart size={18} />{" "}
                  {decision.change.draft
                    ? t("Story (optional)", "कहानी (वैकल्पिक)")
                    : t("Story", "कहानी")}
                  <textarea
                    rows={3}
                    dir="auto"
                    maxLength={2000}
                    value={decision.story}
                    disabled={saving || !!failed || speaking}
                    onChange={(e) => {
                      warn("");
                      setRevisionStory({
                        request: answer.trim(),
                        text: e.target.value,
                      });
                      review({ ...decision, story: e.target.value });
                    }}
                  />
                </label>
              )}
              {!failed && (
                <>
                  {decision.targets.length > 0 && (
                    <div className={s.speak}>
                      <Voice
                        hi={lang === "hi"}
                        command
                        guided
                        uiLanguage={lang}
                        enabled
                        disabled={saving}
                        onActive={speak}
                        onText={(text) => {
                          if (text.length > 2000) {
                            warn(
                              t(
                                "Please shorten your story.",
                                "कृपया अपनी कहानी छोटी करें।",
                              ),
                            );
                            return;
                          }
                          warn("");
                          setRevisionStory({ request: answer.trim(), text });
                          review({ ...decision, story: text });
                        }}
                      />
                      <small>
                        {t(
                          "Dictation replaces the story above.",
                          "बोलने पर ऊपर की कहानी बदल जाएगी।",
                        )}
                      </small>
                    </div>
                  )}
                  {decision.targets.length > 0 && permission}
                  {error && <p role="alert">{error}</p>}
                  <button
                    className={m.link}
                    disabled={saving || speaking}
                    onClick={editRequest}
                  >
                    <Pencil size={16} />
                    {t("Edit request", "अनुरोध बदलें")}
                  </button>
                </>
              )}
              <small>
                {local
                  ? t("This browser only", "सिर्फ़ इस ब्राउज़र में")
                  : t(
                      "Approving shares this change and story with room members.",
                      "मंज़ूरी पर बदलाव और कहानी कमरे के सदस्यों को दिखेंगे।",
                    )}
              </small>
              {failed && <p role="alert">{failed}</p>}
              {!saving && changed && (
                <p role="alert">
                  {t(
                    "The room changed. Please review again.",
                    "कमरा बदल गया है। फिर से जाँचें।",
                  )}
                </p>
              )}
              <div className={m.row}>
                <button disabled={saving} onClick={close}>
                  {failed ? t("Close", "बंद करें") : t("Deny", "मंज़ूर नहीं")}
                </button>
                <button
                  className={s.primary}
                  disabled={
                    saving ||
                    busy ||
                    !!changed ||
                    !!error ||
                    (!decision.change.draft && !decision.story.trim())
                  }
                  onPointerDown={() => {
                    // Android expands the viewport as soon as the field blurs.
                    setReviewHeight(
                      modal.current?.getBoundingClientRect().height,
                    );
                  }}
                  onKeyDown={() => {
                    setReviewHeight(undefined);
                  }}
                  onClick={approve}
                >
                  <Check size={18} />
                  {saving ? (
                    <span role="status">{t("Saving…", "सहेज रहे हैं…")}</span>
                  ) : failed ? (
                    t("Retry", "फिर कोशिश करें")
                  ) : (
                    t("Approve", "मंज़ूर करें")
                  )}
                </button>
              </div>
            </div>
          </>
        )}
      </dialog>
    </>
  );
}
