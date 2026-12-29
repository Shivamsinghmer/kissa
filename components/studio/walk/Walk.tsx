"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowDown,
  House,
  Map,
  Footprints,
  CircleHelp,
  X,
  Undo2,
} from "lucide-react";
import {roomText} from "../roomText";
import { useStoryLanguage } from "../StoryLanguage";
import { interiors } from "../../../lib/placement/interiors";
import { RoomAction } from "../../scene/RoomAction";
import { Artifact } from "../../scene/Artifact";
import { WalkCamera, type Journey } from "../../scene/WalkCamera";
import { District } from "../../scene/District";
import { Model } from "../../../app/world";
import { markerCaptions, type DemoItem } from "../../../lib/placement/markers";
import { HomeFeature } from "../../scene/HomeFeature";
import { levelKey, origin } from "../../../lib/placement/arrangement";
import { featureName, placeFeatures } from "../../../lib/placement/homeFeatures";
import { MemoryMarker } from "../../scene/MemoryMarker";
import { PassageFloor } from "../../scene/PassageFloor";
import { entranceHall, isPassage, passageIn } from "../../../lib/placement/passage";
import {
  type Home,
  centers,
  upperItems,
  rise,
  foot,
  landing,
  wings,
  furnished,
  rooms,
} from "../../../lib/placement/home";
import { Neighbor } from "../../scene/Neighbor";
import {
  landmark,
  vendors,
  type Encounter,
  type Spot,
} from "../../../lib/placement/walk";
import { objectLabel } from "../ObjectPicker";
import { Builder } from "./Builder";
import { Conversation, type Turn } from "./Conversation";
import { ListenMemory, type ReadMemory } from "./ListenMemory";
import ui from "./walk.module.css";

// Keep the controls at native resolution. Reduce only the 3D work on
// devices that consistently take over 125 ms per frame once loaded.
function CheckFrameRate({ simplify }: { simplify: () => void }) {
  const slow = useRef(0);
  useFrame(({ clock }, delta) => {
    if (clock.elapsedTime < 2 || document.hidden) return;
    slow.current = delta > 0.125 ? slow.current + 1 : 0;
    if (slow.current === 6) simplify();
  });
  return null;
}

export default function Walk({
  scene,
  home,
  initialDraft,
  guided = false,
  onRoof = false,
  section = 0,
  family,
  readMemory,
  readOnly,
  commit,
  undo,
  canUndo,
  exit,
  live,
  hi,
  temporary,
}: {
  initialDraft: Home | null;
  guided?: boolean;
  onRoof?: boolean;
  section?: number;
  family?: (id: string, reply?: string) => void;
  readMemory?: ReadMemory;
  readOnly?: boolean;
  scene: DemoItem[];
  home: Home;
  commit: (h: Home) => void;
  undo: () => void;
  canUndo: boolean;
  exit: () => void;
  live: boolean;
  hi: boolean;
  temporary: boolean;
}) {
  const { copy, ui:locale } = useStoryLanguage();
  const t=(en:string,hindi:string)=>roomText(locale,en,hindi);
  function direction(side:"left"|"right"|"back") {
    return locale==="en" ? side : {left:t("Left","बाएँ"),right:t("Right","दाएँ"),back:t("Back","पीछे")}[side];
  }
  const controlsGuide = useRef<HTMLDialogElement>(null);
  const listen = useRef<HTMLButtonElement>(null);
  const directory = useRef<HTMLDialogElement>(null);
  const [stopIndex, setStopIndex] = useState(0);
  const [draft, preview] = useState<Home | null>(initialDraft),
    [map, showMap] = useState(false);
  const plan = draft ?? home,
    overhead = map || !!draft;
  const [floor, setFloor] = useState(false);
  const [editFloor, setEditFloor] = useState(!!initialDraft?.upper);
  const upstairs = !!plan.upper && (draft ? editFloor : floor);
  const base = scene.find(o=>o.asset==="floor");
  const arrangement = base?.asset==="floor" ? base.arrangement : undefined;
  const lower=arrangement?.[levelKey(section,false)], higher=arrangement?.[levelKey(section,true)];
  const features=useMemo(()=>placeFeatures(plan,guided ? scene.filter(o=>o.asset==="marker") : [],lower,higher),[plan,scene,guided,lower,higher]);
  const level=upstairs && features.display.upper ? features.display.upper : features.display;
  const floorFeatures=features.onLevel(upstairs);
  const passage = guided ? passageIn(scene) : undefined;
  const ground = useMemo(
    () => [...furnished(features.display, features.project(scene.filter(item=>!guided || item.asset!=="marker" || !isPassage(item.label)),false),lower), ...vendors],
    [scene,features,lower,guided],
  );
  const upper = useMemo(() => [...upperItems(features.display,higher), ...features.project([],true)], [features,higher]);
  const roof = onRoof && features.roof;
  const items = roof ? [roof.item] : upstairs ? upper : ground;
  const visible = roof || overhead ? items : [...ground, ...upper];
  const props = useMemo(() => items.filter(landmark), [items]);
  const [active, open] = useState<Encounter>(),
    [near, setNear] = useState<Encounter>();
  const captions = guided ? markerCaptions(visible, active?.id ?? near?.id) : null;
  const [journey, go] = useState<Journey | null>(null);
  const [turns, remember] = useState<Record<string, Turn[]>>({});
  const keys = useRef({ keys: new Set<string>(), drag: false });
  const [seen, visit] = useState<string[]>([]);
  const [start, reset] = useState(0);
  const [lightweight, simplify] = useState(false);
  const [switched, setSwitched] = useState<Record<string, boolean>>({});
  function roomName(side: (typeof wings)[number]) {
    const feature=floorFeatures.find(f=>f.side===side);
    if(feature)return featureName({...feature,upper:false},hi);
    const room = level[side];
    return copy && room !== "none" ? copy[room] : rooms[room][hi ? 1 : 0];
  }
  function label(o: Encounter) {
    if (o.asset === "marker") return o.label;
    if ("name" in o) return o.name[hi ? 1 : 0];
    const wing = wings.find(
      (side) =>
        o.id.startsWith((upstairs ? "upper-" : "") + origin(upstairs?higher:lower,side) + "-") &&
        o.id.includes("-" + level[side] + "-"),
    );
    const title =
      "interior" in o
        ? (copy?.[`${o.asset}label`] ?? interiors[o.asset].label[hi ? 1 : 0])
        : copy && o.asset in copy
          ? copy[o.asset as keyof typeof copy]
          : objectLabel(o,locale);
    if (!wing) return title;
    const side = direction(wing);
    return roomName(wing) + " (" + side + ") · " + title.replace(/ [345]$/, "");
  }
  function stop() {
    if (
      active &&
      "interior" in active &&
      active.asset !== "nightstand" &&
      active.asset !== "television"
    ) {
      setSwitched((values) => ({ ...values, [active.id]: false }));
    }
    keys.current.keys.clear();
    go(null);
    open(undefined);
  }
  function walk(to: Spot, object?: Encounter, room = false) {
    stop();
    showMap(false);
    go({ to, object, room });
  }
  function stairs() {
    if (roof || !home.upper || draft || active || journey) return;
    stop();
    showMap(false);
    go({ to: upstairs ? landing : foot, stairs: true });
  }
  function arrive(o?: Encounter) {
    go(null);
    open(o);
    if (o) visit((ids) => (ids.includes(o.id) ? ids : [...ids, o.id]));
  }
  function reposition() {
    stop();
    showMap(false);
    setNear(undefined);
    setFloor(false);
    reset((n) => n + 1);
  }
  useEffect(() => {
    const current = keys.current;
    function keydown(e: KeyboardEvent) {
      if (directory.current?.open || controlsGuide.current?.open) return;
      if (e.key === "Escape") {
        if (draft) preview(null);
        else if (map) showMap(false);
        else if (active || journey) stop();
        else exit();
        return;
      }
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement ||
        active ||
        overhead ||
        e.altKey ||
        e.metaKey ||
        e.ctrlKey
      )
        return;
      const k = e.key.toLowerCase();
      if (k === "l" && !e.repeat && !e.isComposing && near && !journey) listen.current?.click();
      if (k === "e" && !e.repeat && !e.isComposing && near && !journey) walk(near, near);
      if (
        [
          "w",
          "s",
          "a",
          "d",
          "arrowleft",
          "arrowright",
          "arrowup",
          "arrowdown",
        ].includes(k)
      ) {
        e.preventDefault();
        if (journey) go(null);
        current.keys.add(k);
      }
    }
    const up = (e: KeyboardEvent) => current.keys.delete(e.key.toLowerCase());
    const release = () => current.keys.clear();
    window.addEventListener("keydown", keydown);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", release);
    return () => {
      window.removeEventListener("keydown", keydown);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", release);
    };
  });
  const destinations: Record<string, Spot> = roof ? { [hi ? "छत" : "Rooftop"]: {x:0,z:2.15} } : upstairs
    ? {
        [hi ? "छत" : (copy?.terrace ?? "Gallery")]: { x: 0, z: 0.43 },
        [hi ? "सीढ़ियाँ" : (copy?.stairs ?? "Stairs")]: landing,
      }
    : {
        [hi ? "आँगन" : (copy?.courtyard ?? "Courtyard")]: { x: 0, z: 1.28 },
        [hi ? "घर का फाटक" : (copy?.gate ?? "Front gate")]: { x: 0, z: 5.24 },
        [hi ? "बाज़ार" : (copy?.market ?? "Market lane")]: { x: 0, z: 10.81 },
        [hi ? "पिछली गली" : (copy?.lane ?? "Back lane")]: { x: 0, z: -9.72 },
      };
  const roomStops = new Set<string>();
  if (passage && !roof && !upstairs) {
    if(passage===entranceHall){
      const hall=t("Entrance hall","प्रवेश हॉल");
      destinations[hall]={x:0,z:2.25};
      roomStops.add(hall);
    }
    const space=t("Open space","खाली जगह");
    destinations[space]={x:0,z:-.72};
    roomStops.add(space);
  }
  wings.forEach((side) => {
    const [x, z] = centers[side];
    if (!roof && (level[side] !== "none" || floorFeatures.some(f=>f.side===side))) {
      const key =
        roomName(side) +
        " · " +
        (direction(side));
      roomStops.add(key);
      destinations[key] = { x, z: z + 0.47 };
    }
  });
  const visits = props.filter((o) => seen.includes(o.id)).length;
  return (
    <div className={ui.walk + " walk-active"} data-guided={guided}>
      <div className={ui.surface} data-map={overhead} data-edit={!!draft}>
        <Canvas
          shadows={!lightweight}
          camera={{ fov: 68, near: 0.045, far: 115, position: [0, 1.5, 9.65] }}
          dpr={lightweight ? 0.75 : [1, 1.5]}
        >
          {!lightweight && <CheckFrameRate simplify={() => simplify(true)} />}
          <color attach="background" args={["#b8dfed"]} />
          {!overhead && <fog attach="fog" args={["#f9dfbf", 11, 54]} />}
          <hemisphereLight
            intensity={1.84}
            color="#f6fbff"
            groundColor="#eec097"
          />
          <directionalLight
            castShadow={!lightweight}
            position={[-9, 16, 7]}
            color="#ffebc4"
            intensity={2.72}
            shadow-normalBias={0.023}
            shadow-bias={-0.00024}
            shadow-camera-left={-16}
            shadow-camera-right={16}
            shadow-camera-top={16}
            shadow-camera-bottom={-16}
            shadow-mapSize={[1536, 1536]}
          />
          {!roof && <District upstairs={upstairs} home={features.shell} roomName={roomName} map={overhead} hi={hi} />}
          {passage && !roof && !upstairs && <PassageFloor passage={passage}/>}
          <mesh
            rotation-x={-Math.PI / 2}
            position-y={0.016 + (upstairs ? rise : 0)}
            onClick={(event) => {
              if (!keys.current.drag && !draft && !active)
                walk({ x: event.point.x, z: event.point.z });
            }}
          >
            <planeGeometry args={[60, 30]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          {!roof && plan.upper && !overhead && (
            <mesh
              position={[5.85, rise / 2, 3.8]}
              rotation-z={-Math.atan(rise / 4.25)}
              onClick={(e) => {
                e.stopPropagation();
                if (!keys.current.drag) stairs();
              }}
            >
              <boxGeometry args={[5.45, 0.32, 1.24]} />
              <meshBasicMaterial transparent opacity={0} depthWrite={false} />
            </mesh>
          )}
          {visible
            .filter((o) => o.asset === "floor" || landmark(o))
            .map((o) => {
              const feature=features.placed.get(o.id);
              const onUpper=feature?.upper ?? o.id.startsWith("upper-");
              const acting =
                "interior" in o ? !!switched[o.id] : o.id === active?.id;
              return (
                <group
                  key={o.id}
                  position={[o.x, onUpper ? rise : 0, o.z]}
                  rotation-y={o.rotation}
                  onClick={(event) => {
                    if (!landmark(o) || onUpper !== upstairs)
                      return;
                    event.stopPropagation();
                    if (!keys.current.drag && !draft && !active) walk(o, o);
                  }}
                >
                  {feature ? <HomeFeature layout={onUpper?higher:lower} side={feature.side} kind={feature.kind} active={acting}/> : o.asset === "marker" ? (
                    <MemoryMarker label={o.label} caption={captions ? captions.get(o.id) ?? null : o.label} />
                  ) : "name" in o ? (
                    <Neighbor
                      flowers={o.asset === "flowers"}
                      talking={acting}
                    />
                  ) : (
                    <Artifact item={o} active={acting} guided={guided}>
                      {"interior" in o ? (
                        <mesh position-y={o.size[1] / 2}>
                          <boxGeometry args={o.size} />
                          <meshStandardMaterial color="#996643" />
                        </mesh>
                      ) : (
                        <Model item={o} />
                      )}
                    </Artifact>
                  )}
                  {acting && "interior" in o && <RoomAction asset={o.asset} />}
                  {acting && o.asset === "pump" && (
                    <mesh position={[-0.35, 0.592, 0]}>
                      <cylinderGeometry args={[0.022, 0.03, 0.46]} />
                      <meshPhysicalMaterial
                        color="#9feaf6"
                        transparent
                        opacity={0.72}
                      />
                    </mesh>
                  )}
                  {acting && o.asset === "lantern" && (
                    <pointLight
                      color="#ffa53c"
                      intensity={0.7}
                      distance={1.65}
                      position={[0, 0.21, 0]}
                    />
                  )}
                  {acting && o.asset === "radio" && (
                    <>
                      <pointLight
                        color="#ffb238"
                        intensity={0.33}
                        distance={0.85}
                        position={[0.16, 0.32, 0.3]}
                      />
                      <mesh position={[0.2, 0.3, 0.154]}>
                        <planeGeometry args={[0.28, 0.115]} />
                        <meshBasicMaterial
                          transparent
                          opacity={0.27}
                          color="#ffb32b"
                        />
                      </mesh>
                    </>
                  )}
                  {acting && o.asset === "trunk" && (
                    <group position={[0, 0.515, 0]} rotation-y={0.24}>
                      <mesh>
                        <boxGeometry args={[0.44, 0.018, 0.256]} />
                        <meshStandardMaterial color="#ffe6b2" />
                      </mesh>
                      <mesh position={[0, 0.01, 0]}>
                        <boxGeometry args={[0.034, 0.008, 0.26]} />
                        <meshStandardMaterial color="#9d3e22" />
                      </mesh>
                    </group>
                  )}
                  {!active &&
                    !draft &&
                    upstairs === onUpper &&
                    landmark(o) && (
                      <mesh
                        position={[
                          0,
                          o.asset === "neem" ? 1.68 : o.size[1] + 0.21,
                          o.asset === "neem" ? 0.31 : 0,
                        ]}
                      >
                        <octahedronGeometry args={[0.076]} />
                        <meshBasicMaterial
                          color={seen.includes(o.id) ? "#96e1c7" : "#ffbc33"}
                        />
                      </mesh>
                    )}
                </group>
              );
            })}
          <WalkCamera
            key={start}
            onRoof={!!roof}
            upstairs={upstairs}
            changeFloor={() => {
              stop();
              setNear(undefined);
              setFloor(!upstairs);
            }}
            items={props}
            controls={keys}
            home={features.shell}
            overhead={overhead}
            active={active}
            near={setNear}
            journey={journey}
            arrive={arrive}
          />
        </Canvas>
      </div>
      {!draft && (
        <div className={ui.top}>
          <button onClick={exit}>
            <ArrowLeft />
            {guided ? (t("Back to home", "घर पर लौटें")) : family ? hi ? "कमरा" : "Room" : hi ? "स्टूडियो" : (copy?.studio ?? "Studio")}
          </button>
          <span className={ui.title}>
            {plan.setting === "village"
              ? hi
                ? "गाँव"
                : (copy?.placeVillage ?? "Village")
              : hi
                ? "शहर"
                : (copy?.placeCity ?? "City")}{" "}
            · {visits}/{props.length}
          </span>
          <button
            onClick={() => {
              stop();
              showMap(!map);
            }}
            aria-pressed={map}
          >
            <Map />
            {hi ? "नक्शा" : (copy?.map ?? "Map")}
          </button>
          {!readOnly && <button
            className={ui.green}
            onClick={() => {
              stop();
              showMap(false);
              setEditFloor(upstairs);
              preview(home);
            }}
          >
            <House />
            {hi ? "घर बनाएँ" : (copy?.build ?? "Build house")}
          </button>}
          {canUndo && (
            <button
              aria-label={hi ? "घर का बदलाव वापस लें" : "Undo house"}
              onClick={() => {
                reposition();
                undo();
              }}
            >
              <Undo2 />
            </button>
          )}
        </div>
      )}
      {draft ? (
        <Builder
          hi={hi}
          live={live}
          draft={draft}
          reserved={Object.fromEntries(floorFeatures.filter(f=>f.side).map(f=>[f.side,featureName({...f,upper:false},hi)]))}
          needsUpper={features.onLevel(true).length>0}
          upstairs={upstairs}
          setUpstairs={setEditFloor}
          update={preview}
          keep={() => {
            commit(draft);
            preview(null);
            reposition();
          }}
          close={() => preview(null)}
        />
      ) : active ? (
        <Conversation
          key={active.id}
          item={active}
          readMemory={"name" in active ? undefined : readMemory}
          family={family && !("name" in active) ? (reply) => family(active.id, reply) : undefined}
          switched={!!switched[active.id]}
          toggle={() =>
            setSwitched((values) => ({
              ...values,
              [active.id]: !values[active.id],
            }))
          }
          hi={hi}
          name={label(active)}
          live={live}
          close={stop}
          turns={turns[active.id] ?? []}
          remember={(turn) =>
            remember((all) => ({
              ...all,
              [active.id]: [...(all[active.id] ?? []), turn].slice(-20),
            }))
          }
        />
      ) : (
        <>
          <div className={ui.travel}>
            {!roof && plan.upper && !journey && (
              <button className={ui.green} onClick={stairs}>
                {upstairs
                  ? hi
                    ? "नीचे जाएँ"
                    : (copy?.down ?? "Go downstairs")
                  : hi
                    ? "ऊपर जाएँ"
                    : (copy?.up ?? "Go upstairs")}
              </button>
            )}
            {!guided && !journey && !upstairs && (
              <button
                className={ui.green}
                onClick={() => walk({ x: 0, z: 1.28 })}
              >
                <Footprints />
                {hi ? "घर चलें" : (copy?.goHome ?? "Go home")}
              </button>
            )}
            {guided && <>
              <div className={ui.walkActions}>
              <button className={ui.green} onClick={() => { keys.current.keys.clear(); directory.current?.showModal(); }}>
                <Map/>{t("Visit a room", "कहाँ चलें?")}
              </button>
              <button aria-haspopup="dialog" onClick={() => {
                keys.current.keys.clear();
                if (journey) stop();
                controlsGuide.current?.showModal();
              }}>
                <CircleHelp/>{t("Controls", "कैसे घूमें")}
              </button>
              </div>
              <dialog ref={controlsGuide} className={ui.controls} aria-labelledby="walk-help" onKeyDown={event => event.stopPropagation()}>
                <header>
                  <h2 id="walk-help">{t("How to explore", "घर में कैसे घूमें")}</h2>
                  <button aria-label={t("Close controls", "निर्देश बंद करें")} onClick={() => controlsGuide.current?.close()}><X/></button>
                </header>
                <dl className={ui.desktopGuide}>
                  <div><dt><kbd>W</kbd> <kbd>S</kbd></dt><dd>{t("Walk forward or back", "आगे या पीछे चलें")}</dd></div>
                  <div><dt><kbd>A</kbd> <kbd>D</kbd></dt><dd>{t("Step left or right", "बाएँ या दाएँ चलें")}</dd></div>
                  <div><dt><kbd dir="ltr">←↑↓→</kbd></dt><dd>{t("Look around, or drag with the mouse", "चारों ओर देखें या माउस से खींचें")}</dd></div>
                  <div><dt><kbd>E</kbd></dt><dd>{t("Interact with the nearby object", "पास की चीज़ से बातचीत करें")}</dd></div>
                  {readMemory && <div><dt><kbd>L</kbd></dt><dd>{t("Play or stop its saved story", "उसकी याद सुनें या रोकें")}</dd></div>}
                  <div><dt><kbd>Esc</kbd></dt><dd>{t("Close a panel, stop walking or leave the tour", "खुला पैनल बंद करें, रुकें या बाहर जाएँ")}</dd></div>
                </dl>
                <dl className={ui.touchGuide}>
                  <div><dt>{t("Walk", "चलें")}</dt><dd>{t("Tap the floor where you want to go.", "जहाँ जाना है, वहाँ फ़र्श पर छुएँ।")}</dd></div>
                  <div><dt>{t("Look", "देखें")}</dt><dd>{t("Drag one finger across the view.", "एक उँगली से स्क्रीन खींचें।")}</dd></div>
                  <div><dt>{t("Interact", "बात करें")}</dt><dd>{t("Tap an object, or tap Interact when you’re near it.", "चीज़ को छुएँ या पास पहुँचकर बात करें दबाएँ।")}</dd></div>
                  {readMemory && <div><dt>{t("Listen", "सुनें")}</dt><dd>{t("Tap Listen to memory to hear a saved story. Tap Stop memory to end playback.", "याद सुनें दबाएँ। बंद करने के लिए याद रोकें दबाएँ।")}</dd></div>}
                </dl>
                <p>{map ? t("Close Map to walk around.", "घूमने के लिए नक्शा बंद करें।") : t("Use Visit a room to go straight to a room or an object.", "कहीं भी सीधे जाने के लिए ‘कहाँ चलें?’ दबाएँ।")}</p>
              </dialog>
              <dialog className={ui.directory} ref={directory} aria-labelledby="destinations" onKeyDown={event => event.stopPropagation()}>
                <h2 id="destinations">{t("Where would you like to go?", "कहाँ चलें?")}</h2>
                {[...roomStops, ...Object.keys(destinations).filter(key => !roomStops.has(key))].map(key =>
                  <button key={key} onClick={() => {
                    directory.current?.close();
                    walk(destinations[key], undefined, roomStops.has(key));
                  }}><Footprints/>{key}</button>
                )}
                <details>
                  <summary>{t("Walk to an object", "किसी चीज़ के पास जाएँ")}</summary>
                  {props.map(item => (
                    <button key={item.id} onClick={() => {
                      directory.current?.close();
                      walk(item, item);
                    }}>{label(item)}</button>
                  ))}
                </details>
                <button className={ui.green} onClick={() => directory.current?.close()}>
                  {t("Close", "बंद करें")}
                </button>
              </dialog>
            </>}
            {!guided && <select
              value=""
              aria-label={t("Walk to", "जगह चुनें")}
              onChange={(event) => {
                const key = event.target.value;
                event.target.blur();
                const o = props.find((p) => p.id === key);
                if (o) walk(o, o);
                else if (destinations[key])
                  walk(destinations[key], undefined, roomStops.has(key));
              }}
            >
              <option disabled value="">
                {hi ? "कहाँ चलें?" : (copy?.walk ?? "Walk to…")}
              </option>
              {Object.keys(destinations).map((dest) => (
                <option key={dest}>{dest}</option>
              ))}
              {props.map((o) => (
                <option key={o.id} value={o.id}>
                  {label(o)}
                </option>
              ))}
            </select>}
          </div>
          {!guided && !journey && !map && (
            <div className={ui.pad}>
              {(
                [
                  ["w", ArrowUp],
                  ["a", ArrowLeft],
                  ["s", ArrowDown],
                  ["d", ArrowRight],
                ] as const
              ).map(([k, Icon]) => (
                <button
                  key={k}
                  aria-label={k}
                  onPointerDown={(e) => {
                    e.currentTarget.setPointerCapture(e.pointerId);
                    keys.current.keys.add(k);
                  }}
                  onLostPointerCapture={() => keys.current.keys.delete(k)}
                >
                  <Icon />
                </button>
              ))}
            </div>
          )}
          {guided && near && !journey && !map && (
            <section key={near.id} className={ui.nearby} aria-label={t("Nearby object", "पास की चीज़")}>
              <strong aria-live="polite">{label(near)}</strong>
              <button className={ui.green} aria-keyshortcuts="E" onClick={() => walk(near, near)}>
                <span className={ui.desktopGuide}>{locale==="hi" ? <>बात करने के लिए <kbd>E</kbd> दबाएँ</> :
                  <>Press <kbd>E</kbd> to interact</>}</span>
                <span className={ui.touchGuide}>{t("Interact", "बात करें")}</span>
              </button>
              {readMemory && !("name" in near) && <ListenMemory shortcut={listen} id={near.id} read={readMemory}/>}
            </section>
          )}
          <div className={ui.bottom}>
            {journey ? (
              <button onClick={stop}>
                <Footprints />
                {hi ? "रुकें" : (copy?.stopWalking ?? "Stop walking")}
              </button>
            ) : guided && !map && roomStops.size ? (
              <button className={ui.green} onClick={() => {
                const stops = Array.from(roomStops);
                walk(destinations[stops[stopIndex % stops.length]], undefined, true);
                setStopIndex(stopIndex + 1);
              }}><Footprints/>{t("Next room", "अगला कमरा")} · {Array.from(roomStops)[stopIndex % roomStops.size]}</button>
            ) : map ? (
              <span>
                {hi
                  ? "चलने के लिए ज़मीन या वस्तु चुनें"
                  : (copy?.tap ?? "Tap the ground or an object to walk there")}
              </span>
            ) : guided && near ? null : near ? (
              <button className={ui.green} onClick={() => walk(near, near)}>
                <Footprints />
                {label(near)} · E
              </button>
            ) : (
              <span>
                {hi
                  ? "चलने के लिए ज़मीन छुएँ · देखने के लिए खींचें"
                  : (copy?.tap ??
                    "WASD or tap to walk · Drag to look · Tap a gold marker")}
              </span>
            )}
            {temporary && (
              <small>
                {hi ? "इस सत्र तक" : "House changes last this session"}
              </small>
            )}
          </div>
        </>
      )}
    </div>
  );
}
