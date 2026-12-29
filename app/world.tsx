"use client";
import { destination, type Level } from "../lib/placement/arrangement";
import { Canvas, useThree } from "@react-three/fiber";
import { Grid, OrbitControls, Shadow, useProgress } from "@react-three/drei";
import { Artifact } from "../components/scene/Artifact";
import { centers, furnished, wings, type Home } from "../lib/placement/home";
import { HomeFeature } from "../components/scene/HomeFeature";
import type { PlacedFeature } from "../lib/placement/homeFeatures";
import { MemoryMarker } from "../components/scene/MemoryMarker";
import { PassageFloor } from "../components/scene/PassageFloor";
import { isPassage, passageIn } from "../lib/placement/passage";
import { markerCaptions, type DemoItem } from "../lib/placement/markers";
import { householdModel } from "../lib/placement/household";
import { RoomWall } from "../components/scene/RoomWall";
import type { Opening } from "../lib/placement/room";
import { useLayoutEffect, useRef, type ComponentRef } from "react";
import type { PlacedObject, SelectionHandler } from "../lib/contracts/scene";
type XYZ = [number, number, number];
function Box({ p, s, c }: { p: XYZ; s: XYZ; c: string }) {
  return (
    <mesh position={p} receiveShadow castShadow>
      <boxGeometry args={s} />
      <meshStandardMaterial color={c} />
    </mesh>
  );
}
function Bed() {
  return (
    <group>
      <Box p={[0, 0.46, 0]} s={[2, 0.12, 0.94]} c="#aa623b" />
      {Array.from({ length: 18 }, (_, i) => (
        <Box
          key={i}
          p={[(i - 8.5) * 0.1, 0.53, 0]}
          s={[0.085, 0.025, 0.86]}
          c={i % 4 ? "#efd79a" : "#578879"}
        />
      ))}
      {[-0.94, 0.94].flatMap((x) =>
        [-0.4, 0.4].map((d) => (
          <Box
            key={x + ":" + d}
            p={[x, 0.28, d]}
            s={[0.12, 0.56, 0.12]}
            c="#74432f"
          />
        )),
      )}
    </group>
  );
}

function Controls({
  reset,
  focus,
  overhead,
  scale,
}: {
  reset: number;
  focus?: DemoItem;
  overhead: boolean;
  scale: number;
}) {
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null);
  const { camera, size } = useThree();
  useLayoutEffect(() => {
    const orbit = controls.current;
    if (!orbit) return;
    const ratio = size.height / size.width;
    if (focus) {
      const [w, h, d] = focus.size;
      // Look down on small keepsakes so the chowki and its details fill the view.
      const miniature = focus.asset === "marker" && householdModel(focus.label);
      // The standing lamp, filter and fan rise more than 50 cm above the stand.
      const tall = miniature === "kuthuvilakku" || miniature === "water-filter" || miniature === "table-fan";
      const overhead = miniature && !tall;
      const span = Math.max(w, d, overhead ? 0.72 : tall ? 1.02 : h * 1.3, w * ratio, d * ratio);
      orbit.target.set(focus.x, overhead ? 0.136 : h * 0.35, focus.z);
      camera.position
        .set(
          focus.asset === "pump" || focus.asset === "matka" ? -0.46 : 0.55,
          overhead ? 1.14 : focus.asset === "charpai" || focus.asset === "trunk" ? 0.84 : 0.51,
          1.15,
        )
        .normalize()
        .multiplyScalar(span * 2.48)
        .add(orbit.target);
    } else {
      orbit.target.set(0, 0, overhead ? -1.8 : 0);
      camera.position
        .set(overhead ? 0 : 9, overhead ? 17 : 9, overhead ? .01 : 13)
        .multiplyScalar(scale * Math.max(1, 0.94 * ratio));
    }
    camera.lookAt(orbit.target);
    orbit.update();
  }, [camera, focus, reset, size.width, size.height, scale, overhead]);
  return (
    <OrbitControls
      ref={controls}
      makeDefault
      enablePan={false}
      enableRotate={!overhead}
      minDistance={0.65}
      maxDistance={52 * scale}
      maxPolarAngle={1.48}
    />
  );
}
export function Model({ item }: { item: PlacedObject }) {
  const { asset, size } = item;
  switch (asset) {
    case "floor":
      return <Box p={[0, -size[1] / 2, 0]} s={size} c="#dfaa7a" />;
    case "left":
    case "right":
    case "back":
      return (
        <Box
          p={[0, size[1] / 2, 0]}
          s={size}
          c={asset === "back" ? "#edbd90" : "#e5ac7b"}
        />
      );
    case "charpai":
      return <Bed />;
    case "neem":
      return (
        <group>
          <mesh castShadow position={[0, 1.5, 0]}>
            <cylinderGeometry args={[0.12, 0.23, 3, 8]} />
            <meshStandardMaterial color="#774734" />
          </mesh>
          {[
            [0, 3.8, 0],
            [-0.85, 3, 0],
            [0.8, 3, 0.3],
            [0, 3, 1],
            [0, 3, -0.8],
          ].map(([x, y, z], i) => (
            <mesh key={i} position={[x, y, z]} castShadow>
              <dodecahedronGeometry args={[1.15, 1]} />
              <meshStandardMaterial
                flatShading
                color={
                  ["#93aa55", "#568052", "#739449", "#64844a", "#426843"][i]
                }
              />
            </mesh>
          ))}
        </group>
      );
    case "tulsi":
    case "matka":
    case "chair":
    case "tea":
    case "lantern":
    case "trunk":
    case "pump":
      return (
        <Box
          p={[0, size[1] / 2, 0]}
          s={size}
          c={asset === "matka" ? "#ba5832" : "#40655d"}
        />
      );
    case "radio":
      return (
        <group position={[0, 0.25, 0]}>
          <Box p={[0, 0, 0]} s={[0.8, 0.5, 0.3]} c="#81472a" />
          <Box p={[-0.13, 0, 0.16]} s={[0.44, 0.36, 0.03]} c="#e5c083" />
          <Box p={[0.24, 0.1, 0.16]} s={[0.17, 0.1, 0.03]} c="#30281d" />
        </group>
      );
  }
}

function Highlight({ item }: { item: DemoItem }) {
  const [width, , depth] = item.asset === "neem" ? [0.7, 0, 0.7] : item.size;
  return (
    <group position={[0, 0.024, 0]}>
      {[-1, 1].map((side) => (
        <group key={side}>
          <Box
            p={[0, 0, side * (depth / 2 + 0.08)]}
            s={[width + 0.24, 0.028, 0.08]}
            c="#c83e11"
          />
          <Box
            p={[side * (width / 2 + 0.08), 0, 0]}
            s={[0.08, 0.028, depth + 0.16]}
            c="#c83e11"
          />
        </group>
      ))}
    </group>
  );
}

export default function World({
  paused = false,
  overhead = false,
  upstairs = false,
  plan,
  features = [],
  arrangement,
  items,
  reset,
  selectedObjectId,
  focusId,
  onSelect,
  selectFloor = false,
  openings = [],
  hi = false,
  previewIds = [],
  scale = 1,
}: {
  paused?: boolean;
  upstairs?:boolean;
  overhead?:boolean;
  plan?: Home;
  features?: PlacedFeature[];
  arrangement?: Level;
  openings?: Opening[];
  hi?: boolean;
  previewIds?: string[];
  scale?: number;
  items: DemoItem[];
  focusId: string | null;
  reset: number;
  selectedObjectId: string | null;
  onSelect: SelectionHandler;
  selectFloor?: boolean;
}) {
  // Track the whole gesture, including orbits that end where they started.
  const captions = plan ? markerCaptions(items, selectedObjectId) : null;
  const floor = items.find(item=>item.asset==="floor");
  const passage = !upstairs && passageIn(items);
  const loading = useProgress((state) => state.active);
  const gesture = useRef({ x: 0, y: 0, drag: false });
  return (
    <div
      className="scene-viewport"
      inert={paused}
      style={paused ? { visibility: "hidden" } : undefined}
      aria-busy={loading}
      onPointerDownCapture={(e) => {
        gesture.current = { x: e.clientX, y: e.clientY, drag: !e.isPrimary };
      }}
      onPointerMoveCapture={(e) => {
        const start = gesture.current;
        if (Math.hypot(e.clientX - start.x, e.clientY - start.y) > 5)
          start.drag = true;
      }}
    >
      <Canvas
        // Keep the WebGL context and camera while the plan handles input.
        frameloop={paused ? "never" : "demand"}
        shadows
        camera={{ position: [9, 9, 13], fov: 36 }}
        dpr={[1, 1.6]}
        onPointerMissed={() => {
          if (!gesture.current.drag) onSelect(null);
        }}
      >
        <hemisphereLight
          intensity={1.45}
          color="#fff6e4"
          groundColor="#dfbf9d"
        />
        <directionalLight
          castShadow
          position={[-4, 9, 5]}
          color="#fff1d8"
          intensity={2.75}
          shadow-normalBias={0.012}
          shadow-bias={-0.0002}
          shadow-camera-left={-6}
          shadow-camera-right={6}
          shadow-camera-bottom={-6}
          shadow-camera-top={6}
          shadow-mapSize={[1024, 1024]}
        />
        <directionalLight
          position={[4, 4, -3]}
          intensity={0.85}
          color="#e2f0ff"
        />
        <Grid
          args={[24, 24]}
          position={[0, -0.16, 0]}
          cellSize={0.5}
          sectionSize={2}
          cellColor="#d7c6ad"
          sectionColor="#ccb99c"
          fadeDistance={34}
        />
        {plan && floor && <RoomWings level={arrangement} plan={plan} floor={floor} extra={features.map(f=>f.side)}
          visit={id => { if (!gesture.current.drag) onSelect(floor.id.replaceAll("-","")+"-"+(upstairs?"upper-":"")+id); }} />}
        {passage && floor && <PassageFloor passage={passage} width={floor.size[0]} depth={floor.size[2]}/>}
        {items.map((item) => {
          if(item.asset==="marker" && isPassage(item.label))return null;
          const feature = features.find(f=>f.item.id===item.id);
          const dx = floor && feature && feature.side !== "back"
            ? Math.sign(item.x) * (floor.size[0] - 8) / 2 : 0;
          const dz = floor && feature
            ? (feature.side === "back" ? -1 : !feature.side ? 1 : 0) * (floor.size[2] - 6) / 2 : 0;
          const opening = openings.find((o) => o.wallId === item.id);
          return (
            <group
              key={item.id}
              position={[item.x + dx, 0, item.z + dz]}
              rotation={[0, item.rotation, 0]}
              onClick={(event) => {
                event.stopPropagation();
                if (!gesture.current.drag && event.delta <= 5)
                  onSelect(!selectFloor && item.asset === "floor" ? null : item.id);
              }}
            >
              {!["floor", "back", "left", "right"].includes(item.asset) && (
                <Shadow
                  raycast={() => {}}
                  position-y={0.004}
                  scale={
                    item.asset === "neem"
                      ? [1.5, 1.5, 1]
                      : [item.size[0] * 1.6, item.size[2] * 1.7, 1]
                  }
                  color="#40210e"
                  opacity={0.31}
                  colorStop={0.27}
                />
              )}
              {/* Keep the woven surface selectable while the fallback swaps to
                  the model, including the spaces between its strands. */}
              {item.asset === "charpai" && (
                <mesh
                  visible={false}
                  position-y={item.size[1] - 0.03}
                  rotation-x={-Math.PI / 2}
                >
                  <planeGeometry args={[item.size[0], item.size[2]]} />
                </mesh>
              )}
              {feature ? <HomeFeature layout={arrangement} side={feature.side} kind={feature.kind}/> : item.asset === "marker" ? (
                <MemoryMarker label={item.label} caption={captions ? captions.get(item.id) ?? null : item.label} />
              ) : opening ? (
                <RoomWall wall={item} opening={opening} hi={hi} />
              ) : (
                <Artifact item={item} guided={!!plan}>
                  <Model item={item} />
                </Artifact>
              )}
              {(item.id === selectedObjectId || previewIds.includes(item.id)) &&
                !focusId && <Highlight item={item} />}
            </group>
          );
        })}
        <Controls
          overhead={overhead}
          reset={reset}
          scale={scale}
          focus={items.find((o) => o.id === focusId)}
        />
      </Canvas>
    </div>
  );
}

// Reuse the walk's ground-floor furniture and stable memory IDs. Extend
// the sides from the actual courtyard edge, including after a resize.
function RoomWings({plan,floor,extra,visit,level}:{level?:Level;plan:Home;extra:(string|undefined)[];floor:DemoItem;visit:(id:string)=>void}) {
  const furniture = furnished(plan,[floor],level).slice(1);
  const [width,,depth]=floor.size;
  const finish={ochre:"#e3b76f",rose:"#d9917a",blue:"#659b9f"}[plan.finish];
  return wings.map(side=>{
    if(plan[side]==="none" && !extra.includes(side)) return null;
    const back=side==="back";
    const [x,z] = centers[side];
    const offsetX=Math.sign(x)*(width-8)/2;
    const offsetZ=back ? -(depth-6)/2 : 0;
    const w=back?8:4, d=back?4:6;
    return <group key={side} position={[offsetX,0,offsetZ]}>
      <Box p={[x,-.08,z]} s={[w,.16,d]} c={plan.setting==="city"?"#d3c4ae":"#cd976b"}/>
      <Box p={[x,.57,z-d/2]} s={[w,1.14,.12]} c={finish}/>
      <Box p={[x,1.16,z-d/2]} s={[w,.06,.18]} c="#944934"/>
      {furniture.map(item=>item.asset==="marker" || destination(level,item.id.split("-")[0] as typeof side)!==side ? null :
        <group key={item.id} position={[item.x,0,item.z]} rotation-y={item.rotation}
          onClick={event=>{event.stopPropagation();if(event.delta<=5)visit(item.id);}}>
          <Artifact item={item}><Box p={[0,item.size[1]/2,0]} s={item.size} c="#a17655"/></Artifact>
        </group>)}
    </group>;
  })
}
