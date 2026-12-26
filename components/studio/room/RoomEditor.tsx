"use client";
import { Wordmark } from "../../ui/Wordmark";
import { RoomNavigation } from "../../invites/RoomNavigation";
import dynamic from "next/dynamic";
import Image from "next/image";
import { useMemo, useState } from "react";
import {
  Box,
  PanelsTopLeft,
  Languages,
  Landmark,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  RotateCw,
  Undo2,
  RotateCcw,
  BookOpen,
} from "lucide-react";
import { Badge } from "../../../app/Badge";
import { catalogue } from "../../../lib/catalogue";
import { assets, type Scene } from "../../../lib/scene";
import { isKissaError } from "../../../lib/contracts/rooms";
import {
  isKitchen,
  isOpening,
  movable,
  solids,
  type Edit,
  type Portal,
} from "../../../lib/placement/room";
import {
  layoutKey,
  roomStore,
  proposeScene,
  type Draft,
} from "../../../lib/placement/roomStore";
import { objectLabel } from "../ObjectPicker";
import { MemoryPanel } from "../../memories/MemoryPanel";
import { createMemoryFixtureClient } from "../../../lib/memories/fixture";
import { getClient } from "../../../lib/client";
import { useRoom, type Mode } from "./useRoom";
import { Plan } from "./Plan";
import styles from "./room.module.css";

const World = dynamic(() => import("../../../app/world"), { ssr: false });
const nudges = [
  [-0.25, 0, ArrowLeft, "Left", "बाएँ"],
  [0, -0.25, ArrowUp, "Back", "पीछे"],
  [0, 0.25, ArrowDown, "Forward", "आगे"],
  [0.25, 0, ArrowRight, "Right", "दाएँ"],
] as const;
const starter: Scene = [
  "floor",
  "left",
  "back",
  "right",
  "neem",
  "charpai",
  "charpai",
  "radio",
];

export default function RoomEditor({
  roomId,
  mode,
}: {
  roomId: string;
  mode: Mode;
}) {
  const [hi, language] = useState(false);
  const lang = hi ? "hi" : "en";
  const t = (en: string, hindi: string) => (hi ? hindi : en);
  const [id, select] = useState<string | null>(null);
  const [memoryObjectId, setMemoryObjectId] = useState<string | null>(null);
  const [memoryRefresh, refreshMemories] = useState(0);
  const memoryClient = useMemo(
    () =>
      mode === "live" ? getClient("live") : createMemoryFixtureClient(),
    [mode],
  );
  const [draft, stage] = useState<Draft | null>(null);
  const [map, toggle] = useState(false);
  const [reset, center] = useState(0);
  const [busy, wait] = useState(false);
  const [error, warn] = useState<"fit" | "save" | "refresh" | null>(null);
  const { room, status, setRoom, reload } = useRoom(roomId, mode);
  const local = mode === "local";
  const stale = !!draft && draft.baseRevision !== room?.revision;
  const current = stale ? null : draft;
  const items = current?.objects ?? room?.objects ?? [];
  const objects = solids(items),
    ports = items.filter(isOpening);
  const selected = objects.find((o) => o.id === id);
  const memoryObject = objects.find(
    (object) =>
      object.id === memoryObjectId &&
      (object.asset === "neem" || object.asset === "charpai") &&
      room?.objects.some((saved) => saved.id === object.id),
  );
  const canOpenMemories =
    !!selected &&
    !draft &&
    (selected.asset === "neem" || selected.asset === "charpai") &&
    room?.objects.some((object) => object.id === selected.id);
  const floor = objects.find((o) => o.asset === "floor");
  const [width, , depth] = floor?.size ?? [8, 0, 6];
  const opening = ports.find((o) => o.wallId === id);
  const kind = opening && (isKitchen(opening) ? "kitchen" : opening.asset);
  const portals: [Portal, string][] = [
    ["door", t("Doorway", "दरवाज़ा")],
    ["window", t("Window", "खिड़की")],
    ["kitchen", t("Kitchen entrance", "रसोई का दरवाज़ा")],
  ];
  const edit = current?.edit;
  const changed = objects.filter(
    (o) =>
      JSON.stringify(o) !==
        JSON.stringify(room?.objects.find((p) => p.id === o.id)) ||
      (edit?.type === "opening" && edit.wallId === o.id),
  );
  const locked = busy || !!draft;
  const label = (o: (typeof objects)[number]) => objectLabel(o, lang);
  function choose(value: string | null) {
    if (!locked) {
      select(value);
      warn(null);
    }
  }
  function preview(edit: Edit) {
    if (!room || !local || busy) return;
    const proposal = proposeScene(room, edit);
    if (!proposal) {
      const old = room.objects.find((o) => o.id === id);
      if (
        (edit.type === "move" &&
          old &&
          edit.x === old.x &&
          edit.z === old.z &&
          edit.rotation % (Math.PI * 2) === old.rotation) ||
        (edit.type === "resize" &&
          old &&
          edit.width === old.size[0] &&
          edit.depth === old.size[2]) ||
        (edit.type === "opening" &&
          draft &&
          !stale &&
          (room.objects.filter(isOpening).find((p) => p.wallId === edit.wallId)
            ?.id ?? null) ===
            (edit.kind ? edit.kind + "-" + edit.wallId : null))
      ) {
        stage(null);
        warn(null);
        return;
      }
      warn("fit");
      return;
    }
    warn(null);
    stage(proposal);
  }
  async function decide(action: "accept" | "discard" | "undo") {
    if (!room || busy || !local) return;
    wait(true);
    warn(null);
    try {
      const apply = () => {
        const store = roomStore(localStorage, layoutKey(roomId));
        return action === "undo"
          ? store.undoScene(room.revision)
          : store.reviewProposal(draft!, action);
      };
      // A discard only reads. Never commit a revision without a cross-tab lock.
      if (action !== "discard" && !navigator.locks) {
        warn("save");
        return;
      }
      const next = action === "discard"
        ? apply()
        : await navigator.locks.request(layoutKey(roomId), apply);
      setRoom(next);
      if (action === "accept" && edit?.type === "add")
        select(changed[0]?.id ?? null);
      stage(null);
    } catch (e) {
      if (isKissaError(e, "stale_revision")) {
        setRoom(roomStore(localStorage, layoutKey(roomId)).getScene());
        warn("refresh");
      } else warn("save");
    } finally {
      wait(false);
    }
  }
  const summary =
    edit?.type === "opening"
      ? (portals.find((p) => p[0] === edit.kind)?.[1] ??
        t("Close opening", "दीवार बंद करें"))
      : edit?.type === "resize"
        ? width + " × " + depth + " m"
        : edit?.type === "move" && selected
          ? label(selected) +
            " · " +
            selected.x +
            " / " +
            selected.z +
            " m · " +
            Math.round((selected.rotation * 180) / Math.PI) +
            "°"
          : changed.map(label).join(", ");
  return (
    <main className={styles.room} lang={lang}>
      <header>
        <a href="/" aria-label={t("Back to Kissa", "किस्सा पर वापस जाएँ")}>
          <Wordmark />
        </a>
        {roomId !== "demo-home" && status === "ready" && (
          <RoomNavigation key={roomId} roomId={roomId} />
        )}
        {roomId === "demo-home" && (
          <span className={styles.name}>{t("Room plan", "नक्शा")}</span>
        )}
        <Badge dot tone={local ? "warning" : "neutral"}>
          {local
            ? t("This browser only", "सिर्फ़ इस ब्राउज़र में")
            : t("Read only", "केवल देखें")}
        </Badge>
        <button onClick={() => language(!hi)}>
          <Languages size={17} />
          {hi ? "English" : "हिन्दी"}
        </button>
      </header>
      {!room || status !== "ready" ? (
        <section className={styles.message}>
          <h1 role="status">
            {
              {
                loading: t("Opening the courtyard…", "आँगन खुल रहा है…"),
                denied: t(
                  "Sign in with a room member’s account to view this room.",
                  "यह कमरा देखने के लिए सदस्य के खाते से साइन इन करें।",
                ),
                offline: t(
                  "Connection lost. Reconnect to open this room.",
                  "कनेक्शन टूट गया। फिर से जुड़ें।",
                ),
                failed: t(
                  "Couldn’t read this room. Your saved layout is untouched.",
                  "कमरा नहीं खुला। सहेजा नक्शा सुरक्षित है।",
                ),
                ready: "",
              }[status]
            }
          </h1>
          {status !== "loading" && (
            <button onClick={reload}>{t("Retry", "फिर कोशिश करें")}</button>
          )}
        </section>
      ) : (
        <>
          <section className={styles.view}>
            {!items.length ? (
              <div className={styles.introduction}>
                <Image
                  src="/story/summer.webp"
                  alt=""
                  width={1672}
                  height={941}
                  priority
                  unoptimized
                />
                <h1>
                  {local ? (
                    hi ? (
                      "दादी की रसोई कहाँ थी?"
                    ) : (
                      <>
                        Where was <em>Dadi’s kitchen?</em>
                      </>
                    )
                  ) : (
                    t("This room is empty.", "यह कमरा खाली है।")
                  )}
                </h1>
              </div>
            ) : map && floor ? (
              <Plan
                items={items}
                hi={hi}
                selected={selected?.id ?? null}
                select={choose}
                move={(change) => {
                  if (
                    !locked ||
                    (edit?.type === "move" &&
                      change.type === "move" &&
                      edit.id === change.id)
                  )
                    preview(change);
                }}
              />
            ) : (
              <World
                items={objects}
                reset={reset}
                selectedObjectId={selected?.id ?? null}
                onSelect={choose}
                focusId={null}
                openings={ports}
                hi={hi}
                scale={Math.max(1, width / 8, depth / 7)}
                previewIds={changed.map((o) => o.id)}
              />
            )}
            {!!floor && local && (
              <div className={styles.toggle}>
                <button aria-pressed={!map} onClick={() => toggle(false)}>
                  <Box size={17} />
                  3D
                </button>
                <button aria-pressed={map} onClick={() => toggle(true)}>
                  <PanelsTopLeft size={17} />
                  {t("Floor plan", "नक्शा")}
                </button>
                {!map && (
                  <button
                    aria-label={t("Reset view", "दृश्य रीसेट करें")}
                    onClick={() => center(reset + 1)}
                  >
                    <RotateCcw size={17} />
                  </button>
                )}
              </div>
            )}
          </section>
          <aside>
            <div className={styles.line}>
              <h2>{t("Courtyard", "आँगन")}</h2>
              <small>
                {t("Revision", "संस्करण")} {room.revision}
              </small>
              {local && (
                <button
                  disabled={locked || !room.canUndo}
                  aria-label={t("Undo", "वापस लें")}
                  onClick={() => decide("undo")}
                >
                  <Undo2 size={18} />
                </button>
              )}
            </div>
            {local && !locked && (
              <>
                {!floor && (
                  <button
                    className={styles.primary}
                    onClick={() => preview({ type: "add", assets: starter })}
                  >
                    <Landmark size={18} />
                    {t("Try a furnished courtyard", "सजा हुआ आँगन देखें")}
                  </button>
                )}
                <select
                  aria-label={t("Add to room", "कमरे में जोड़ें")}
                  value=""
                  onChange={(e) =>
                    preview({
                      type: "add",
                      assets: [e.target.value as Scene[number]],
                    })
                  }
                >
                  <option disabled value="">
                    {t("＋ Add to room", "＋ कमरे में जोड़ें")}
                  </option>
                  {assets.map((a) => (
                    <option
                      key={a}
                      value={a}
                      disabled={
                        objects.filter((o) => o.asset === a).length >=
                        (a === "charpai" ? 2 : 1)
                      }
                    >
                      {catalogue[a][lang]}
                    </option>
                  ))}
                </select>
              </>
            )}
            {!!objects.length && (!draft || edit?.type !== "add") && (
              <select
                aria-label={t("Select object", "वस्तु चुनें")}
                value={selected?.id ?? ""}
                disabled={locked}
                onChange={(e) => choose(e.target.value || null)}
              >
                <option value="">{t("Select object", "वस्तु चुनें")}</option>
                {objects.map((o) => (
                  <option key={o.id} value={o.id}>
                    {label(o)}
                  </option>
                ))}
              </select>
            )}
            {canOpenMemories && selected && (
              <button
                className={styles.memoriesButton}
                type="button"
                aria-haspopup="dialog"
                onClick={() => setMemoryObjectId(selected.id)}
              >
                <BookOpen size={18} aria-hidden="true" />
                {t("Open memories", "यादें पढ़ें")}
              </button>
            )}
            {local && !draft && !selected && (
              <p>
                {floor
                  ? t(
                      "Select a wall for openings or the courtyard to resize it. Drag furniture on the floor plan.",
                      "दरवाज़े के लिए दीवार या आकार के लिए आँगन चुनें। नक्शे पर सामान खिसकाएँ।",
                    )
                  : t(
                      "Start with one wall or try a layout. Review every change before keeping it.",
                      "एक दीवार से शुरू करें या पूरा आँगन देखें। हर बदलाव पहले जाँचें।",
                    )}
              </p>
            )}
            {local && selected && !stale && edit?.type !== "add" && (
              <fieldset disabled={busy} key={id}>
                {movable(selected) ? (
                  <>
                    <output aria-label={t("Position", "स्थान")}>
                      X {selected.x.toFixed(2)} · Z {selected.z.toFixed(2)} m ·{" "}
                      {Math.round((selected.rotation * 180) / Math.PI)}°
                    </output>
                    <div className={styles.line}>
                      {nudges.map(([dx, dz, Icon, en, hindi]) => (
                        <button
                          key={en}
                          aria-label={t(en, hindi) + " 25 cm"}
                          onClick={() =>
                            preview({
                              type: "move",
                              id: selected.id,
                              x: selected.x + dx,
                              z: selected.z + dz,
                              rotation: selected.rotation,
                            })
                          }
                        >
                          <Icon size={18} />
                        </button>
                      ))}
                      <button
                        aria-label={t("Rotate 90°", "90° घुमाएँ")}
                        onClick={() =>
                          preview({
                            type: "move",
                            id: selected.id,
                            x: selected.x,
                            z: selected.z,
                            rotation: selected.rotation + Math.PI / 2,
                          })
                        }
                      >
                        <RotateCw size={18} />
                      </button>
                    </div>
                  </>
                ) : selected.asset === "floor" ? (
                  <>
                    {[t("Width", "चौड़ाई"), t("Depth", "गहराई")].map(
                      (axis, i) => (
                        <label key={axis}>
                          {axis} · {i ? depth : width} m
                          <input
                            type="range"
                            min="4"
                            max="24"
                            step=".5"
                            value={i ? depth : width}
                            onChange={(e) =>
                              preview({
                                type: "resize",
                                width: i ? width : +e.target.value,
                                depth: i ? +e.target.value : depth,
                              })
                            }
                          />
                        </label>
                      ),
                    )}
                  </>
                ) : (
                  <>
                    {portals.map(([key, title]) => (
                      <button
                        key={key}
                        aria-pressed={key === kind}
                        onClick={() =>
                          preview({
                            type: "opening",
                            wallId: selected.id,
                            kind: key === kind ? null : key,
                          })
                        }
                      >
                        {title}
                      </button>
                    ))}
                  </>
                )}
              </fieldset>
            )}
            {draft && (
              <section className={styles.review}>
                <p role="status">
                  {stale
                    ? t(
                        "Another tab changed this room. Check your edit again.",
                        "दूसरे टैब में कमरा बदला। बदलाव फिर जाँचें।",
                      )
                    : t("Preview", "झलक") + " · " + summary}
                </p>
                <div className={styles.line}>
                  <button disabled={busy} onClick={() => decide("discard")}>
                    {t("Discard", "हटाएँ")}
                  </button>
                  {stale ? (
                    <button disabled={busy} onClick={() => preview(draft.edit)}>
                      {t("Preview again", "फिर देखें")}
                    </button>
                  ) : (
                    <button
                      className={styles.primary}
                      disabled={busy}
                      onClick={() => decide("accept")}
                    >
                      {t("Keep changes", "बदलाव रखें")}
                    </button>
                  )}
                </div>
              </section>
            )}
            {error && (
              <p role="alert">
                {error === "fit"
                  ? t(
                      "That change doesn’t fit. Try a clear space or a larger floor.",
                      "जगह खाली करें या आँगन बड़ा करें।",
                    )
                  : error === "refresh"
                    ? t(
                        "Room refreshed. Review it again.",
                        "कमरा बदला है। फिर जाँचें।",
                      )
                    : t(
                        "Couldn’t save in this browser. Check storage and retry.",
                        "सहेज नहीं पाए। स्टोरेज जाँचकर फिर कोशिश करें।",
                      )}
              </p>
            )}
          </aside>
          {memoryObject && (
            <MemoryPanel
              key={`${roomId}:${memoryObject.id}:${memoryRefresh}`}
              roomId={roomId}
              objectId={memoryObject.id}
              objectLabel={label(memoryObject)}
              client={memoryClient}
              onClose={() => setMemoryObjectId(null)}
              onChanged={(changedObjectId) => {
                if (changedObjectId === memoryObject.id) {
                  refreshMemories((current) => current + 1);
                }
              }}
            />
          )}
        </>
      )}
    </main>
  );
}
