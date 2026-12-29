"use client";
import { LanguagePicker } from "../../ui/LanguagePicker";
import indic from "../../../messages/studio/indic.json";
import { roomText } from "../roomText";
import { passageIn, entranceHall, openSpace } from "../../../lib/placement/passage";
import { Wordmark } from "../../ui/Wordmark";
import { RoomNavigation } from "../../invites/RoomNavigation";
import { FamilyPath } from "../../ui/FamilyPath";
import dynamic from "next/dynamic";
import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Box,
  PanelsTopLeft,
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
import { FIXTURE_ROOM_ID, isKissaError } from "../../../lib/contracts/rooms";
import {
  isKitchen,
  preview as previewLayout,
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
import { MarkerDialog } from "../MarkerDialog";
import { HouseholdOptions } from "../HouseholdOptions";
import { householdLabel } from "../../../lib/placement/household";
import { featureName, featureFor, featureKinds, placeFeatures, rooftop, sectionPlan } from "../../../lib/placement/homeFeatures";
import { ArrangePlan } from "./ArrangePlan";
import {removedRoom, roomsOnFloor} from "../../../lib/placement/removeRoom";
import type {Shift} from "../../../lib/placement/floorBoard";
import {levelKey} from "../../../lib/placement/arrangement";
import { groupLabels } from "../../../lib/placement/markers";
import { sectionOf, sectionItems } from "../../../lib/placement/room";
import { MemoryPanel } from "../../memories/MemoryPanel";
import { practiceMemories } from "../../../lib/memories/practice";
import { useApp } from "../../i18n/AppProviders";
import { getClient } from "../../../lib/client";
import { useRoom, type Mode } from "./useRoom";
import { Plan } from "./Plan";
import styles from "./room.module.css";
import { FamilySearch } from "./FamilySearch";
import { MemoryIndex, Prompt } from "./Guide";
import { FamilyPlan } from "./FamilyPlan";
import { HomeInterview } from "./HomeInterview";
import { FamilyHelper } from "./FamilyHelper";
import {interviewEdit, type Interview} from "../../../lib/placement/interview";
import type {VoiceConfig} from "../../../lib/memoryTools";
import {speaksWith, type SpokenLanguage} from "../../../lib/languages";
import {HomeCall} from "./HomeCall";
import { floorNumber, floorPrefix } from "../../../lib/placement/levels";
import { studioPlan } from "../../../lib/placement/transfer";
import { emptyHome } from "../../../lib/placement/guidedHome";
import { familyTargets } from "../../../lib/placement/family";
import {
  defaultHome,
  rooms,
  wings,
  type Home,
} from "../../../lib/placement/home";
import { assetNames, place } from "../../../lib/placement/demo";
import { StoryLanguage } from "../StoryLanguage";

const Walk = dynamic(() => import("../walk/Walk"), { ssr: false });

const roomChoices = ["kitchen","bedroom","living",...featureKinds.filter(k=>k!=="mango" && k!=="well")] as const;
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
  const state = useRoom(roomId, mode);
  return (
    <Editor
      key={roomId + ":" + state.epoch}
      roomId={roomId}
      mode={mode}
      state={state}
    />
  );
}

function Editor({
  roomId,
  mode,
  state,
}: {
  roomId: string;
  mode: Mode;
  state: ReturnType<typeof useRoom>;
}) {
  const { lang: ui, setLang, api, dir, user, t: shell } = useApp();
  const hi = ui === "hi";
  const t = (en: string, hindi: string) => roomText(ui, en, hindi);
  const guided = roomId !== FIXTURE_ROOM_ID;
  const description = useRef<{ text: string; setting: Home["setting"]; consent?:boolean } | null>(null);
  const [saved, setSaved] = useState(false);
  const [familySlot, setFamilySlot] = useState<HTMLDivElement|null>(null);
  const [backdrop, setBackdrop] = useState<Home["setting"]>("village");
  const [manual, setManual] = useState(false);
  const [interview,setInterview]=useState<Interview[]>([]);
  const [voice,configure]=useState<VoiceConfig>();
  const [call,connect]=useState<SpokenLanguage>();
  const [sketch,draw]=useState<Draft|null>(null);
  // A family carrying an explicit studio layout should see its preview first.
  const [quick,setQuick]=useState(()=>!!studioPlan());
  const simple = guided && (!manual || !state.room?.canEdit);
  const [arrival, setArrival] = useState<{ id: string; tab: "stories" | "questions" }>();
  const [id, select] = useState<string | null>(null);
  const [lastVisit, rememberVisit] = useState<{id:string; revision:number; section:number; upper:boolean}>();
  const [walk, tour] = useState<number | null>(null);
  const [reply, seed] = useState<string>();
  const [naming, setNaming] = useState(false);
  const [memoryObjectId, setMemoryObjectId] = useState<string | null>(null);
  const memoryClient = useMemo(() => {
    if (mode === "live") return getClient("live");
    return mode === "local" && memoryObjectId
      ? practiceMemories(roomId, memoryObjectId, api.client)
      : null;
  }, [mode, roomId, memoryObjectId, api]);
  const [draft, stage] = useState<Draft | null>(null);
  const [compare, setCompare] = useState<string | null>(null);
  const [page, setPage] = useState(0);
  const [roofSelected, selectRoof] = useState(false);
  const [upper, showUpper] = useState(false);
  const [map, toggle] = useState(false);
  const [reset, center] = useState(0);
  const [busy, wait] = useState(false);
  const saving = useRef(false);
  const [error, warn] = useState<"protected" | "same" | "fit" | "save" | "refresh" | "check" | null>(
    null,
  );
  const { room, status, setLocal, reload, commit } = state;
  const local = mode === "local";
  const editable = !!room?.canEdit;
  const pending = room?.pending;
  const stale = !!draft && (!!pending || draft.baseRevision !== room?.revision);
  const current = stale ? null : draft;
  const reviewing = !draft && pending && editable ? pending : null;
  const comparing = !!reviewing && compare === reviewing.id;
  const canInterview=simple && editable && !!room && !room.objects.length && !pending && !quick && !draft;
  // A call keeps its starting language, even when the header changes.
  const calling=!!(call && canInterview && voice);
  useEffect(()=>{
    if(!canInterview || local || voice)return;
    const job=new AbortController();
    fetch("/api/story-tools",{cache:"no-store",signal:job.signal}).then(r=>r.ok?r.json():null)
      .then(config=>{if(!job.signal.aborted && config?.homeVoice)configure(config.homeVoice)}).catch(()=>{});
    return ()=>job.abort();
  },[canInterview,local,voice]);
  useEffect(()=>{
    if(call && !calling){connect(undefined);draw(null)}
    if(room?.objects.length || pending){draw(null);setInterview(prev=>prev.length?[]:prev)}
  },[call,calling,room?.objects.length,pending]);
  const layout =
    current?.objects ??
    (comparing ? null : reviewing?.objects) ??
    (canInterview && (!call || calling) ? sketch?.objects : null) ??
    room?.objects ??
    [];
  useEffect(() => {
    if (!room) return;
    if (!room.canEdit) stage(null);
    if (id && !room.objects.some((o) => o.id === id)) select(null);
  }, [room, id]);
  const sectionLabels = new Map<number, string[]>([[0, []]]);
  for (const item of layout) {
    if (item.asset !== "marker") continue;
    const index = sectionOf(item);
    const names = sectionLabels.get(index) ?? [];
    if (names.length < 3) names.push(item.label);
    sectionLabels.set(index, names);
  }
  const pages = [...sectionLabels.keys()].sort((a, b) => a - b);
  const section = pages.includes(page) ? page : 0;
  const items = sectionItems(layout,section);
  const objects = solids(items),
    ports = items.filter(isOpening);
  const selected = objects.find((o) => o.id === id);
  const supportsMarkers = local || room?.markerVersion === 1;
  const floor = objects.find((o) => o.asset === "floor");
  const showingPlan = map && !!floor;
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
      JSON.stringify(ports.find((p) => p.wallId === o.id)) !==
        JSON.stringify(
          room?.objects.filter(isOpening).find((p) => p.wallId === o.id),
        ),
  );
  const locked = busy || !!draft || !!reviewing || calling;
  const label = (o: (typeof objects)[number]) => objectLabel(o, ui, objects);
  // The memory panel may only target a confirmed selection. Labels can
  // change with the locale, while the room and object keys stay constant.
  const memoryTarget =
    !locked && selected && status === "ready"
      ? { roomId, objectId: selected.id, objectLabel: label(selected) }
      : null;
  const supportsHouse = local || room?.homeVersion === 1;
  const baseHome = floor?.asset === "floor" ? floor.home : undefined;
  const extraFloor = floorNumber(sectionLabels.get(section)?.[0]??"");
  const floorPages=pages.filter(p=>p!==0 && floorNumber(sectionLabels.get(p)?.[0]??"")>0);
  const canonical = baseHome ? sectionPlan(baseHome,section) : undefined;
  if(extraFloor && canonical && section) delete canonical.upper;
  const interviewing=canInterview && supportsHouse && supportsMarkers;
  const positions = floor?.asset==="floor" ? floor.arrangement : undefined;
  const lower = positions?.[levelKey(section,false)], higher=positions?.[levelKey(section,true)];
  const markers=objects.filter(o=>o.asset==="marker");
  const features = canonical ? placeFeatures(canonical,markers,lower,higher) : undefined;
  const home = features?.display;
  const arranged = !!(features && positions && (higher || lower));
  const roof = roofSelected ? features?.roof : undefined;
  const upstairs = !!(!roof && guided && upper && home?.upper);
  const removalEnabled = local || room?.removalVersion===1;
  const deletable = guided && !interviewing && editable && !locked && baseHome && !roof
    ? roomsOnFloor(layout,section,upstairs) : [];
  const removal = room && (reviewing || current?.edit.type==="removeRoom") ? removedRoom(room.objects,reviewing?.objects??layout) : undefined;
  const replacement = removal && roomsOnFloor(reviewing?.objects ?? layout, removal.edit.section, removal.edit.upper)
    .find(r=>r.edit.side===removal.edit.side && r.marker && !room?.objects.some(item=>item.id===r.marker));
  const replaceLabel = replacement ? featureName({kind:replacement.kind,upper:false},hi) : "";
  const confirmRemoval = replacement ? t("Replace room","कमरा बदलें") : t("Delete room","कमरा हटाएँ");
  const cancelRemoval = replacement ? t("Cancel replacement","बदलाव रद्द करें") : t("Cancel deletion","कमरा रहने दें");
  const roomTitle=(r:ReturnType<typeof roomsOnFloor>[number])=>[
    r.floor ? t("Floor ","मंज़िल ")+r.floor : r.edit.upper?t("Upper floor","ऊपरी मंज़िल"):t("Ground floor","भूतल"),
    r.edit.section && !r.floor ? t("Section ","हिस्सा ")+r.edit.section : "",
    {left:t("Left","बाएँ"),right:t("Right","दाएँ"),back:t("Back","पीछे")}[r.edit.side],
    featureName({kind:r.kind,upper:false},hi),
  ].filter(Boolean).join(" · ");
  const level = upstairs && home ? {...home,...home.upper} : home;
  const guidedMap = guided && showingPlan && !!home;
  const showing = roof ? [roof] : features?.onLevel(upstairs) ?? [];
  const pieces={supportsMarkers};
  const targets =
    status === "ready" && room ? familyTargets(room.objects, hi, ui) : [];
  // A dashboard shortcut is only a hint. Match against the authenticated
  // room's saved objects before mounting a memory panel or reading anything.
  useEffect(() => {
    if (!guided || !room || status !== "ready" || locked) return;
    const query = new URLSearchParams(location.hash.slice(1));
    const key = query.get("memory");
    if (!key) return;
    history.replaceState(history.state, "", location.pathname + location.search);
    if (!familyTargets(room.objects).some(item => item.id === key)) return;
    const question = query.get("question");
    const focus = question || query.get("story");
    if (focus) setArrival({ id: focus, tab: question ? "questions" : "stories" });
    setMemoryObjectId(key);
  }, [room, guided, status, locked]);
  const confirmed = targets.find((o) => o.id === memoryObjectId);
  const solid =
    room && solids(room.objects).find((o) => o.id === confirmed?.id);
  const openMemoryTarget =
    confirmed && room
      ? {
          roomId,
          objectId: confirmed.id,
          objectLabel: solid
            ? objectLabel(solid, ui, solids(room.objects))
            : confirmed.title,
        }
      : null;
  useEffect(() => {
    if (!confirmed) setMemoryObjectId(null);
  }, [confirmed?.id]);
  function choose(value: string | null) {
    if (!locked) {
      rememberVisit(undefined);
      select(value);
      warn(null);
    }
  }
  function rearrangePlan(shift:Shift) {
    if (!editable || !room || pending || busy || stale || edit?.type==="removeRoom") return;
    const start = edit?.type === "arrange" ? edit.start : edit;
    const edits = edit?.type === "arrange" ? edit.edits : [];
    const next:Edit = {type:"arrange",start,edits:[...edits,{shift,section,upper:upstairs}]};
    const updated=proposeScene(room,next);
    if(!updated && !previewLayout(room.objects,next)){warn("fit");return;}
    stage(updated);
    setSaved(false);
    warn(null);
  }
  function previewMarker(label: string) {
    setNaming(false);
    select(null);
    preview({ type: "marker", id: crypto.randomUUID(), label });
  }

  function showSketch(next:Draft|null,n:number) {
    const target=next?.objects.find(o=>o.asset==="marker" && floorNumber(o.label)===n);
    setPage(n>2 && target?sectionOf(target):0);
    selectRoof(false);showUpper(n===2);select(null);draw(next);
  }
  function preview(edit: Edit) {
    if (!room || !editable || pending || busy) return;
    setSaved(false);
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
          (() => {
            const saved = room.objects
              .filter(isOpening)
              .find((p) => p.wallId === edit.wallId);
            return (
              (saved && isKitchen(saved)
                ? "kitchen"
                : (saved?.asset ?? null)) === edit.kind
            );
          })())
      ) {
        stage(null);
        warn(null);
        return;
      }
      warn(edit.type==="house" && previewLayout(room.objects,edit) ? "same" : "fit");
      return;
    }
    warn(null);
    const existing = new Set(room.objects.map((item) => item.id));
    const latest = proposal.objects.filter((o) => o.asset === "marker" && !existing.has(o.id));
    if (edit.type==="marker" || edit.type==="house") {
      const newRoof = latest.find(o => o.asset === "marker" && rooftop(featureFor(o.label)?.kind));
      selectRoof(!!newRoof && (!!room.objects.length || latest.length === 1));
      const next = newRoof ? sectionOf(newRoof) : latest.length && room.objects.length ? sectionOf(latest[latest.length-1]) : 0;
      setPage(next);
      select(null);
    }
    if (simple && edit.type==="house") {
      const view = placeFeatures(edit.home, proposal.objects.filter(o=>o.asset==="marker").filter(o=>!o.section));
      const { shell } = view;
      const newest = latest.at(-1);
      showUpper(newest?.asset==="marker" && room.objects.length && featureFor(newest.label)?.upper ? true : !!shell.upper && wings.some(side=>shell.upper![side]!=="none") &&
        wings.every(side=>shell[side]==="none") && !view.onLevel(false).length &&
        !edit.assets.some(a=>a!=="floor"));
      toggle(false);
    }
    stage(proposal);
  }
  async function decide(action: "accept" | "discard" | "undo" | "share") {
    if (!room || saving.current || !editable) return;
    if (action === "discard" && draft) {
      stage(null);
      warn(null);
      return;
    }
    setSaved(false);
    saving.current = true;
    wait(true);
    warn(null);
    try {
      if (action === "share" && current) {
        await commit({ type: "share", draft: current });
      } else if (action === "undo") {
        await commit({ type: "undo" });
      } else if (action === "accept" || action === "discard") {
        if (reviewing) await commit({ type: action, id: reviewing.id });
        else if (local && current && action === "accept") {
          const key = layoutKey(roomId);
          const saved = await navigator.locks.request(key, () =>
            roomStore(localStorage, key).reviewProposal(current, "accept"),
          );
          setLocal(saved);
        } else return;
      } else return;
      if (action === "accept" && guided) {
        setInterview([]);
        setQuick(false);
        description.current = null;
        setSaved(true);
      }
      if (action === "accept" && edit?.type === "marker") select(edit.id);
      else if (action === "accept" && edit?.type === "add")
        select(changed[0]?.id ?? null);
      stage(null);
    } catch (e) {
      if (isKissaError(e, "stale_revision")) {
        reload();
        warn("refresh");
      } else if(e instanceof Error && isKissaError(e,"invalid") && e.message==="room_has_memories") warn("protected");
      else warn(local ? "save" : "check");
    } finally {
      saving.current = false;
      wait(false);
    }
  }
  const summary =
    removal ? roomTitle(removal) + " — " + (replacement ? t("Replace this room and its furnishings with ", "कमरे और उसके सामान की जगह बनाएँ · ") + replaceLabel : t("Remove this room and its furnishings","यह कमरा और इसका सामान हटाएँ")) +
      (removal.inside.length ? " · " + removal.inside.map(v=>v.item.label).join(", ") : "") :
    edit?.type === "arrange" ? t("Rearranged floor plan","बदला हुआ नक्शा") + " · " + edit.edits.length :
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
          : groupLabels(changed
              .map((o) => {
                const port = ports.find((p) => p.wallId === o.id);
                const feature =
                  port && (isKitchen(port) ? "kitchen" : port.asset);
                if (feature)
                  return (
                    label(o) +
                    " · " +
                    portals.find(([key]) => key === feature)?.[1]
                  );
                if (
                  reviewing &&
                  room?.objects.some((p) => isOpening(p) && p.wallId === o.id)
                )
                  return (
                    label(o) + " · " + t("Close opening", "दीवार बंद करें")
                  );
                if (o.asset === "floor")
                  return label(o) + " " + width + " × " + depth + " m";
                if (reviewing && movable(o))
                  return (
                    label(o) +
                    " (" +
                    o.x +
                    ", " +
                    o.z +
                    " m · " +
                    Math.round((o.rotation * 180) / Math.PI) +
                    "°)"
                  );
                return label(o);
              }))
              .join(", ");
  function houseName(plan: Home) {
    const passage = passageIn(objects);
    const directions = {
      left:t("Left","बाएँ"),right:t("Right","दाएँ"),back:t("Back","पीछे")
    };
    const row = (level: Pick<Home, "left" | "right" | "back">) =>
      wings.flatMap(side=>{
          const feature=features?.onLevel(level===plan.upper).find(f=>f.side===side);
          if(guided && level[side]==="none" && !feature) return [];
          return [directions[side] + " · " + (feature ? featureName({...feature,upper:false},hi) : t(rooms[level[side]][0],rooms[level[side]][1]))];
        })
        .join(" / ");
    return (
      <div className={styles.plan}>
        <strong>
          {plan.setting === "city" ? t("City","शहर") : t("Village","गाँव")} ·{" "}
          {{blue:t("Blue","नीला"),rose:t("Pink","गुलाबी"),ochre:t("Yellow","पीला")}[plan.finish]}
        </strong>
        {guided && (plan.upper || features?.roof || !!floorPages.length) && <div className={styles.levels}>
          <button aria-pressed={!extraFloor && !upstairs && !roof} onClick={()=>{if(extraFloor)setPage(0);selectRoof(false);showUpper(false)}}>
            {ui==="hi"?"भूतल":ui==="en"?"Ground floor":indic[ui].ground}
          </button>
          {(plan.upper || extraFloor>0 && baseHome?.upper) && <button aria-pressed={upstairs} onClick={()=>{if(extraFloor)setPage(0);selectRoof(false);showUpper(true)}}>{t("Upper floor","ऊपरी मंज़िल")}</button>}
          {floorPages.map(p=><button key={p} aria-pressed={section===p} onClick={()=>{setPage(p);selectRoof(false);showUpper(false);select(null)}}>
            {hi?"मंज़िल ":"Floor "}{floorNumber(sectionLabels.get(p)?.[0]??"")}
          </button>)}
          {features?.roof && <button aria-pressed={!!roof} onClick={()=>selectRoof(true)}>{hi ? "छत" : "Rooftop"}</button>}
        </div>}
        {features?.roof && <small>{featureName(features.roof,hi)}</small>}
        {passage && <small>{passage===entranceHall?t("Entrance hall → Open space","प्रवेश हॉल → खाली जगह"):t("Open space","खाली जगह")}</small>}
        <small>{row(plan)}</small>
        {plan.upper && (
          <small>
            {t("Upstairs", "ऊपर")} · {row(plan.upper)}
          </small>
        )}
      </div>
    );
  }
  useEffect(() => {
    if (walk !== null && walk !== room?.revision) {
      tour(null);
      warn("refresh");
    }
  }, [walk, room?.revision]);
  if (room && walk === room.revision && status === "ready" && supportsHouse) {
    const editingPlan = current?.edit.type === "house";
    return (
      <StoryLanguage.Provider
        value={{
          lang: api.choices().preferences.speech,
          ui,
          target: api.choices().preferences.captions,
          auto: true,
        }}
      >
        <Walk
          guided={guided}
          section={section}
          onRoof={!!roof}
          scene={objects.length ? objects : place(["floor"])}
          home={canonical ?? (guided ? emptyHome : defaultHome)}
          hi={hi}
          initialDraft={home ? null : guided ? emptyHome : defaultHome}
          live={false}
          temporary={false}
          exit={() => tour(null)}
          readOnly={arranged || !!roof || section>0 || (locked && !editingPlan) || !editable}
          canUndo={false}
          undo={() => {}}
          commit={(next) => {
            tour(null);
            if (JSON.stringify(next) !== JSON.stringify(home))
              preview({
                type: "house",
                home: next,
                assets: current?.edit.type === "house" ? current.edit.assets : [],
                markers: current?.edit.type === "house" ? current.edit.markers : undefined,
                positions: current?.edit.type === "house" ? current.edit.positions : undefined,
              });
          }}
          readMemory={!guided || locked || !home ? undefined : async (walkId) => {
            const target = targets.find(item => item.walkId === walkId);
            if (!target) throw Error("Unknown object");
            const client = local ? practiceMemories(roomId, target.id, api.client) : memoryClient;
            if (!client) throw Error("Missing memory client");
            const memories = await client.getMemories(roomId, target.id);
            const story = memories.stories
              .filter(item => item.roomId === roomId && item.objectId === target.id)
              .sort((a,b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))[0];
            if (!story) return null;
            const recording = story.audioRef && client.getPlaybackUrl
              ? await client.getPlaybackUrl(roomId, story.id) : undefined;
            return { text: story.text, language: story.language, url: recording?.url };
          }}
          family={
            locked || !home
              ? undefined
              : (key, text) => {
                  const target = targets.find((item) => item.walkId === key);
                  if (!target) return;
                  tour(null);
                  seed(text);
                  setMemoryObjectId(target.id);
                }
          }
        />
      </StoryLanguage.Provider>
    );
  }
  return (
    <main className={styles.room} data-guided={guided} data-simple={simple} data-calling={calling || (interviewing && !!sketch)} data-kissa-room lang={ui} dir={dir}>
      <header>
        <a href="/" aria-label={t("Back to Kissa", "किस्सा पर वापस जाएँ")}>
          <Wordmark />
        </a>
        {roomId !== "demo-home" && status === "ready" && (
          <RoomNavigation key={roomId} roomId={roomId} familySlot={familySlot} />
        )}
        {roomId === "demo-home" && (
          <span className={styles.name}>{t("Room plan", "नक्शा")}</span>
        )}
        <Badge dot tone={local ? "warning" : "neutral"}>
          {local
            ? t("This browser only", "सिर्फ़ इस ब्राउज़र में")
            : editable
              ? t("Shared room", "साझा कमरा")
              : t("Read only", "केवल देखें")}
        </Badge>
        <LanguagePicker label={shell.language} value={ui} choose={setLang} />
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
          <section className={styles.view} data-arrange={guidedMap && !roof}>
            {!items.length ? (
              <div className={styles.introduction} data-city={simple && backdrop === "city"}>
                <Image
                  src={simple && backdrop === "city" ? "/story/city.webp" : "/story/summer.webp"}
                  alt=""
                  width={simple && backdrop==="city" ? 1760 : 1672}
                  height={simple && backdrop==="city" ? 720 : 941}
                  priority
                  unoptimized
                />
                <h1>
                  {!guided ? (
                    ui !== "en" ? (
                      t("Where was Dadi’s kitchen?", "दादी की रसोई कहाँ थी?")
                    ) : (
                      <>
                        Where was <em>Dadi’s kitchen?</em>
                      </>
                    )
                  ) : (
                    editable
                      ? t("Let’s build your home", "चलिए, अपना घर बनाएँ")
                      : t("This room is empty.", "यह कमरा खाली है।")
                  )}
                </h1>
              </div>
            ) : (
              <World
                paused={showingPlan && !roof}
                overhead={guidedMap}
                upstairs={upstairs}
                arrangement={upstairs?higher:lower}
                items={roof ? [roof.item] : guided && features ? features.project(upstairs && floor ? [floor] : objects,upstairs) : objects}
                features={guided ? showing : []}
                reset={reset}
                selectedObjectId={selected?.id ?? null}
                onSelect={key => {
                  choose(key);
                  if (simple && !locked && key && targets.some(item => item.id === key)) {
                    seed(undefined);
                    setMemoryObjectId(key);
                  }
                }}
                selectFloor
                focusId={null}
                openings={ports}
                hi={hi}
                plan={guided ? level : undefined}
                scale={Math.max(guided && level && (showing.length || wings.some(side=>level[side]!=="none")) ? (guidedMap?1.85:1.56) : 1, width / 8, depth / 7)}
                previewIds={changed.map((o) => o.id)}
              />
            )}
            {guidedMap && !roof && <ArrangePlan key={section + (upstairs ? "u":"g")} layout={layout} section={section} upper={upstairs} locked={interviewing || !editable || !!pending || stale || busy || !!removal} submit={rearrangePlan} />}
            {showingPlan && !guidedMap && (
              <Plan
                items={items}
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
            )}
            {!!floor && !roof && (editable || map || simple) && (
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
          <aside
            data-family={simple && !!floor && !locked && !interviewing}
            data-room-id={memoryTarget?.roomId}
            data-object-id={memoryTarget?.objectId}
            data-object-label={memoryTarget?.objectLabel}
          >
            {simple && !calling && (!floor || interviewing || draft || reviewing || saved) &&
              <FamilyPath stage={draft||reviewing?"check":saved&&floor?"share":"describe"}/>}
            {calling && voice && call && <HomeCall voice={voice} language={call} roomId={roomId}
              draw={(edit,n,setting)=>{
                if(setting)setBackdrop(setting);
                const draft=edit?proposeScene(room,edit):null;
                if(edit && !draft)return false;
                showSketch(draft,n);
                return true;
              }}
              leave={()=>{connect(undefined);showSketch(null,1);setBackdrop("village")}}
              review={()=>{if(sketch){stage(sketch);connect(undefined);draw(null)}}}/>}
            {simple && !locked && <>
              {saved && <p className={styles.saved} role="status">{t("Home saved. You can add a memory now.", "घर सहेज लिया। अब आप अपनी यादें जोड़ सकते हैं।")}</p>}
              {!editable && (
                <div className={styles.plan}>
                  <p role="status">{t("Read only", "केवल देखें")}</p>
                  <button onClick={reload}>{t("Reload room", "कमरा फिर खोलें")}</button>
                </div>
              )}
              {interviewing && <HomeInterview roomId={roomId} local={local} history={interview}
                call={voice && speaksWith(ui)?()=>connect(ui as SpokenLanguage):undefined}
                update={steps=>{
                  setInterview(steps);
                  const last=steps.at(-1);
                  setBackdrop(last?.setting??"village");
                  const populated=last && (Object.keys(last.answers).length || last.outside);
                  showSketch(populated?proposeScene(room,interviewEdit(last,ui)):null,interview.at(-1)?.level??1);
                }}
                skip={()=>{showSketch(null,1);description.current={text:description.current?.text??"",setting:backdrop};setQuick(true)}}
                preview={preview}/>}
              {!interviewing && (editable || !!floor) && <Prompt text={!floor
                ? t("Where was your home?", "आपका घर कहाँ था?")
                : t("What would you like to do?", "आप क्या करना चाहेंगे?")} />}
              {!!targets.length && <>
                <p className={styles.familyNote}>{t("Pick something in the home or choose it from the list. You can listen first or leave a story.", "घर में किसी चीज़ पर दबाएँ या सूची से चुनें। याद सुनें या अपनी कहानी जोड़ें।")}</p>
                <div ref={setFamilySlot} className={styles.familySlot}/>
              </>}
              {!!targets.length && <MemoryIndex startOpen={!saved && targets.length <= 12} targets={targets.map(item => {
                const obj = objects.find(o => o.id === item.id);
                return obj ? { ...item, title: label(obj) } : item;
              })} visit={key => { seed(undefined); setMemoryObjectId(key); }}>
                <FamilySearch roomId={roomId} local={local}
                  targets={targets} visit={key => { seed(undefined); setMemoryObjectId(key); }} />
              </MemoryIndex>}
              {editable && !interviewing && <FamilyPlan key={room.revision} hi={hi} live={!local}
                guided {...pieces} onSetting={setBackdrop} draftRef={description} first={!floor} home={baseHome ?? emptyHome} houses={supportsHouse}
                assets={assetNames(solids(layout))} preview={preview}/>}
              {quick && !floor && <button onClick={()=>setQuick(false)}>{t("Ask me one question at a time","एक बार में एक सवाल पूछें")}</button>}


            </>}
            {!simple && <div className={styles.line}>
              <h2>{t("Courtyard", "आँगन")}</h2>
              <small>
                {t("Revision", "संस्करण")} {room.revision}
              </small>
              {editable && (
                <button
                  disabled={locked || !room.canUndo}
                  aria-label={t("Undo", "वापस लें")}
                  onClick={() => decide("undo")}
                >
                  <Undo2 size={18} />
                </button>
              )}
            </div>}
            {pages.length>1 && <div className={styles.levels}>
              <label>{hi?"घर का हिस्सा":"Home section"}
                <select aria-label={hi?"घर का हिस्सा":"Home section"} value={section}
                  onChange={e=>{const next=Number(e.target.value); setPage(next); selectRoof(false); select(null);
                    const extras=sectionItems(layout,next).filter(o=>o.asset==="marker");
                    showUpper(next>0 && extras.length>0 && extras.every(o=>featureFor(o.label)?.upper));
                  }}>
                  {pages.map((n,i)=>{
                    const names = sectionLabels.get(n) ?? [];
                    return <option key={n} value={n}>{i+1} / {pages.length} · {n===0?(hi?"मुख्य घर":"Main home"):names.join(", ")}</option>
                  })}
                </select>
              </label>
            </div>}
            {home && !calling && houseName(home)}
            {guided && !interviewing && editable && !locked && baseHome && supportsMarkers && <label>
              {hi?"कमरा जोड़ें":"Add a room"}
              <select aria-label={hi?"कमरा जोड़ें":"Add a room"} value="" onChange={e=>{
                const kind=roomChoices.find(k=>k===e.target.value);
                if(e.target.value===openSpace || e.target.value===entranceHall){
                  preview({type:"house",home:baseHome,assets:[],markers:[{id:crypto.randomUUID(),label:e.target.value,targetSection:0}]});
                  return;
                }
                if(!kind)return;
                const prefix=rooftop(kind)?"":floorPrefix(extraFloor);
                preview({type:"house",home:baseHome,assets:[],markers:[{id:crypto.randomUUID(),label:prefix+featureName({kind,upper:upstairs && !rooftop(kind)},hi)}]});
              }}>
                <option value="" disabled>{hi?"कमरा चुनें":"Choose a room"}</option>
                {!section && !upstairs && !roof && !passageIn(objects) && <>
                  <option value={openSpace}>{t("Open space","खाली जगह")}</option>
                  <option value={entranceHall}>{t("Entrance hall → Open space","प्रवेश हॉल → खाली जगह")}</option>
                </>}
                {roomChoices.filter(kind => !rooftop(kind) || (!features?.roof || (features.roof.kind==="terrace" && kind==="clothesline"))).map(kind=><option key={kind} value={kind}>{featureName({kind,upper:upstairs && !rooftop(kind)},hi)}</option>)}
              </select>
            </label>}
            {!!deletable.length && !removalEnabled && <details className={styles.deleteNote}>
              <summary>{t("Delete a room", "कमरा हटाएँ")}</summary>
              <p>{t("Room removal is available in practice homes only. Shared homes are waiting for the database update. Your rooms and memories are safe.", "अभी केवल अभ्यास वाले घर में कमरा हटा सकते हैं। साझा घर के लिए अपडेट बाकी है। आपके कमरे और यादें सुरक्षित हैं।")}</p>
            </details>}
            {!!deletable.length && removalEnabled && <label className={styles.deleteNote}>
              {t("Delete a room","कमरा हटाएँ")}
              <select value="" aria-label={t("Delete a room","कमरा हटाएँ")} onChange={e=>{
                const choice=deletable.find(r=>r.edit.side===e.target.value);
                if(choice)preview(choice.edit);
              }}>
                <option value="" disabled>{t("Choose a room to preview","झलक के लिए कमरा चुनें")}</option>
                {deletable.map(r=><option key={r.edit.side} value={r.edit.side}>{roomTitle(r)}</option>)}
              </select>
            </label>}
            {current?.edit.type === "house" && !roof && !arranged && section === 0 && (
              <small>
                {t("Choose Build house inside the walk to adjust rooms before approval.", "झलक में घर बनाएँ चुनकर कमरे बदलें।")}
              </small>
            )}
            {!interviewing && supportsHouse && (home || (editable && !locked && (!simple || floor))) && (
              <button
                className={styles.tour}
                onClick={() => tour(room.revision)}
              >
                <Landmark size={17} />
                {home
                  ? locked
                    ? t("Walk preview", "झलक में घूमें")
                    : t("Walk through home", "घर में घूमें")
                  : t("Build a family house", "परिवार का घर बनाएँ")}
              </button>
            )}
            {simple && !locked && editable && room.canUndo && (
              <button className={styles.undo} onClick={() => decide("undo")}>
                <Undo2 size={19}/>{t("Undo last change", "पिछला बदलाव वापस लें")}
              </button>
            )}
            {!simple && <>
            {!locked &&
              targets.some(
                (o) => o.interior || ports.some((p) => p.id === o.id),
              ) && (
                <select
                  aria-label={t("Room memories", "कमरे की यादें")}
                  value=""
                  onChange={(e) => {
                    seed(undefined);
                    setMemoryObjectId(e.target.value);
                  }}
                >
                  <option value="" disabled>
                    {t("Explore rooms and openings", "कमरे और दरवाज़े देखें")}
                  </option>
                  {targets
                    .filter(
                      (o) => o.interior || ports.some((p) => p.id === o.id),
                    )
                    .map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.title}
                      </option>
                    ))}
                </select>
              )}
            {editable && !locked && (
              <>
                <FamilyPlan
                  key={room.revision}
                  hi={hi}
                  live={guided || !local}
                  privateEditor={guided}
                  {...pieces}
                  home={baseHome ?? (guided ? emptyHome : defaultHome)}
                  houses={supportsHouse}
                  assets={assetNames(solids(layout))}
                  preview={preview}
                />
                {!floor && (
                  <button
                    className={styles.primary}
                    onClick={() => preview({ type: "add", assets: starter })}
                  >
                    <Landmark size={18} />
                    {t("Try a furnished courtyard", "सजा हुआ आँगन देखें")}
                  </button>
                )}
                {naming && (
                  <MarkerDialog
                    hi={hi}
                    initial=""
                    onClose={() => setNaming(false)}
                    onPreview={previewMarker}
                  />
                )}
                <select
                  aria-label={t("Add to room", "कमरे में जोड़ें")}
                  value=""
                  onChange={(e) => {
                    const value = e.target.value;
                    if (value === "marker") return setNaming(true);
                    const label = householdLabel(value, hi);
                    if (label) return previewMarker(label);
                    const asset=value as Scene[number];
                    if (guided && supportsMarkers && catalogue[asset].placement==="ground" &&
                      layout.filter(o=>o.asset===asset).length >= (asset==="charpai"?2:1)){
                      return previewMarker(hi ? catalogue[asset].hi : catalogue[asset].en);
                    }
                    setPage(0);
                    preview({ type: "add", assets: [asset] });
                  }}
                >
                  <option disabled value="">
                    {"＋ " + t("Add to room", "कमरे में जोड़ें")}
                  </option>
                  {supportsMarkers && (
                    <option value="marker">
                      {t("Named marker", "नाम वाला निशान")}
                    </option>
                  )}
                  {assets.map((a) => (
                    <option
                      key={a}
                      value={a}
                      disabled={
                        !(guided && supportsMarkers && catalogue[a].placement==="ground") && layout.filter((o) => o.asset === a).length >=
                        (a === "charpai" ? 2 : 1)
                      }
                    >
                      {t(catalogue[a].en, catalogue[a].hi)}
                    </option>
                  ))}
                  {supportsMarkers && (
                    <HouseholdOptions hi={hi} disabled={false} everyday={guided} />
                  )}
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
            {memoryTarget && (
              <button
                className={styles.memoriesButton}
                type="button"
                aria-haspopup="dialog"
                onClick={() => {
                  seed(undefined);
                  setMemoryObjectId(memoryTarget.objectId);
                }}
              >
                <BookOpen size={18} aria-hidden="true" />
                {t("Open memories", "यादें पढ़ें")}
              </button>
            )}
            {!locked && !!floor && !memoryObjectId && (
              <FamilySearch
                key={room.revision}
                roomId={roomId}
                local={local}
                targets={targets}
                visit={(key) => {
                  seed(undefined);
                  setMemoryObjectId(key);
                }}
              />
            )}
            {editable && !locked && !selected && (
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
            {editable &&
              selected &&
              !reviewing &&
              !stale &&
              edit?.type !== "add" && (
                <fieldset disabled={busy} key={id}>
                  {movable(selected) ? (
                    <>
                      <output aria-label={t("Position", "स्थान")}>
                        X {selected.x.toFixed(2)} · Z {selected.z.toFixed(2)} m
                        · {Math.round((selected.rotation * 180) / Math.PI)}°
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
            </>}
            {guided && editable && !locked && (
              <button className={styles.switchMode} onClick={() => {
                setManual(!manual);
                toggle(false);
                select(null);
              }}>{manual ? t("Back to guided view", "आसान तरीके पर लौटें") : t("Edit house manually", "खुद बदलाव करें")}</button>
            )}
            {reviewing && (
              <section className={styles.review} aria-busy={busy}>
                <p role="status">
                  {comparing
                    ? t("Saved layout", "सहेजा हुआ नक्शा")
                    : t("Shared preview", "साझा झलक") + " · " + summary}
                </p>
                <small>
                  {local
                    ? t(
                        "Open this room in another tab to review together. Only this browser can see the preview.",
                        "साथ में जाँचने के लिए इसी ब्राउज़र के दूसरे टैब में यह कमरा खोलें।",
                      )
                    : t(
                        "The saved room stays the same until approval.",
                        "मंज़ूरी तक सहेजा कमरा वैसा ही रहेगा।",
                      )}
                </small>
                <button
                  disabled={busy}
                  onClick={() => setCompare(comparing ? null : reviewing.id)}
                >
                  {comparing
                    ? t("View preview", "झलक देखें")
                    : t("Compare with saved room", "सहेजे कमरे से तुलना करें")}
                </button>
                {!comparing && (
                  <div className={styles.line}>
                    <button disabled={busy} onClick={() => decide("discard")}>
                      {removal ? cancelRemoval : simple ? t("Keep it as before", "पहले जैसा रखें") : t("Discard", "हटाएँ")}
                    </button>
                    <button
                      disabled={busy}
                      className={styles.primary}
                      onClick={() => decide("accept")}
                    >
                      {removal ? confirmRemoval : simple ? t("Yes, keep this", "हाँ, ऐसा ही रखें") : t("Approve", "मंज़ूर करें")}
                    </button>
                  </div>
                )}
              </section>
            )}
            {draft && editable && (
              <section className={styles.review}>
                {simple && !local && <p>{t("Choose “Show my family” to preview this together. Then choose “Yes, keep this” to save. You can do both yourself.", "“परिवार को दिखाएँ” से झलक देखें। फिर “हाँ, ऐसा ही रखें” से सहेजें। दोनों काम आप खुद कर सकते हैं।")}</p>}
                <p role="status">
                  {pending
                    ? t(
                        "A shared preview is waiting. Discard your draft to review it.",
                        "साझा झलक देखने के लिए अपना बदलाव हटाएँ।",
                      )
                    : stale
                      ? t(
                          "The room changed. Check your edit again.",
                          "कमरा बदला। बदलाव फिर जाँचें।",
                        )
                      : (replacement ? t("Replace this room?", "यह कमरा बदलें?") : removal ? t("Delete this room?", "यह कमरा हटाएँ?") : simple ? t("Does this look right?", "क्या ऐसा ही था?") : t("Preview", "झलक")) + " · " + summary}
                </p>
                <div className={styles.line}>
                  <button disabled={busy} onClick={() => decide("discard")}>
                    {draft.edit.type==="removeRoom" ? cancelRemoval : simple ? t("Keep it as before", "पहले जैसा रखें") : t("Discard", "हटाएँ")}
                  </button>
                  {pending || (stale && draft.edit.type==="removeRoom") ? null : stale ? (
                    <button disabled={busy} onClick={() => preview(draft.edit)}>
                      {t("Preview again", "फिर देखें")}
                    </button>
                  ) : (
                    <button
                      className={styles.primary}
                      disabled={busy}
                      onClick={() => decide(local ? "accept" : "share")}
                    >
                      {local
                        ? removal ? confirmRemoval : t("Keep changes", "बदलाव रखें")
                        : simple ? t("Show my family", "परिवार को दिखाएँ") : t("Share preview", "झलक साझा करें")}
                    </button>
                  )}
                </div>
                {local && !stale && (
                  <button disabled={busy} onClick={() => decide("share")}>
                    {t("Share preview across tabs", "दूसरे टैब में झलक दिखाएँ")}
                  </button>
                )}
              </section>
            )}
            {busy && (
              <small role="status">
                {t("Checking the room…", "कमरा जाँच रहे हैं…")}
              </small>
            )}
            {error && (
              <p role="alert">
                {error === "protected" ? t("This room has a saved story or question. Keep the room to protect those memories.","इस कमरे में कहानी या सवाल सहेजा है। यादें सुरक्षित रखने के लिए कमरा नहीं हटाया जा सकता।") : error === "same" ? t("This is already in your home. Describe another detail.","यह पहले से आपके घर में है। कुछ और बताइए।") : error === "fit"
                  ? t(
                      "That change doesn’t fit. Try a clear space or a larger floor.",
                      "जगह खाली करें या आँगन बड़ा करें।",
                    )
                  : error === "check"
                    ? t(
                        "Couldn’t confirm the change. Check the latest room before trying again.",
                        "बदलाव की पुष्टि नहीं हुई। दोबारा कोशिश से पहले कमरा जाँचें।",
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
            {error === "check" && (
              <button onClick={reload}>
                {t("Reload room", "कमरा फिर खोलें")}
              </button>
            )}
          </aside>
          {guided && editable && supportsHouse && supportsMarkers && room.objects.some(o=>o.asset==="floor")
            && !openMemoryTarget && <FamilyHelper key={user?.id} room={room} roomId={roomId} local={local}
                  section={section}
                  selected={lastVisit && lastVisit.revision===room.revision && lastVisit.section===section && lastVisit.upper===upstairs ? lastVisit.id : selected?.id}
                  setting={baseHome?.setting??"village"} activeLevel={extraFloor || (upstairs ? 2 : 1)} locked={locked} commit={commit} previewRemoval={preview}
                visit={(next,upper,key)=>{
                  setPage(next);showUpper(upper);selectRoof(false);toggle(false);setManual(false);select(null);
                  if(key){seed(undefined);setArrival(undefined);setMemoryObjectId(key);}
                }}/>}
          {openMemoryTarget && memoryClient && (
            <MemoryPanel
              key={`${openMemoryTarget.roomId}:${openMemoryTarget.objectId}`}
              {...openMemoryTarget}
              client={memoryClient}
              target={confirmed}
              initialReply={reply}
              arrival={arrival}
              initialLanguage={api.choices().preferences.speech}
              practice={local}
              onClose={() => {
                if (room) rememberVisit({id:openMemoryTarget.objectId,revision:room.revision,section,upper:upstairs});
                seed(undefined);
                setArrival(undefined);
                setMemoryObjectId(null);
              }}
              onChanged={() => {
                if (!local) reload();
              }}
            />
          )}
        </>
      )}
    </main>
  );
}
