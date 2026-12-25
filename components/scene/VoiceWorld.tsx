"use client";
import { Canvas, useThree, type ThreeEvent } from "@react-three/fiber";
import {
  ContactShadows,
  Instance,
  Instances,
  OrbitControls,
} from "@react-three/drei";
import { useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import { catalogue } from "../../lib/catalogue";
import type { PlacedObject } from "../../lib/contracts/scene";
import { Artifact } from "./Artifact";

type XYZ = [number, number, number];

/* ---------------------------------------------------------------- textures */
/* Everything is drawn here, in code: no image files, nothing fetched, so the
   room looks the same offline and in a screenshot. */

function canvasTexture(
  draw: (ctx: CanvasRenderingContext2D, size: number) => void,
  repeat: number,
) {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx) draw(ctx, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeat, repeat);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

function noise(ctx: CanvasRenderingContext2D, size: number, alpha: number) {
  for (let i = 0; i < size * 26; i += 1) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const shade = Math.random() > 0.5 ? 255 : 0;
    ctx.fillStyle = `rgba(${shade},${shade},${shade},${alpha * Math.random()})`;
    ctx.fillRect(x, y, 1.6, 1.6);
  }
}

function useRoomMaterials() {
  return useMemo(() => {
    const mud = canvasTexture((ctx, size) => {
      ctx.fillStyle = "#c9a273";
      ctx.fillRect(0, 0, size, size);
      for (let i = 0; i < 90; i += 1) {
        ctx.strokeStyle = `rgba(150,112,74,${0.05 + Math.random() * 0.1})`;
        ctx.lineWidth = 1 + Math.random() * 2;
        ctx.beginPath();
        ctx.arc(
          Math.random() * size,
          Math.random() * size,
          12 + Math.random() * 46,
          0,
          Math.PI * (0.4 + Math.random()),
        );
        ctx.stroke();
      }
      noise(ctx, size, 0.16);
    }, 6);

    const plaster = canvasTexture((ctx, size) => {
      ctx.fillStyle = "#e8c9a4";
      ctx.fillRect(0, 0, size, size);
      for (let i = 0; i < 140; i += 1) {
        ctx.strokeStyle = `rgba(180,140,104,${0.04 + Math.random() * 0.08})`;
        ctx.lineWidth = 1 + Math.random() * 3;
        const x = Math.random() * size;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.bezierCurveTo(x + 8, size * 0.3, x - 6, size * 0.7, x + 3, size);
        ctx.stroke();
      }
      noise(ctx, size, 0.1);
    }, 3);

    const wood = canvasTexture((ctx, size) => {
      ctx.fillStyle = "#8d5334";
      ctx.fillRect(0, 0, size, size);
      for (let i = 0; i < 70; i += 1) {
        ctx.strokeStyle = `rgba(64,36,22,${0.08 + Math.random() * 0.16})`;
        ctx.lineWidth = 1 + Math.random() * 2.4;
        const y = Math.random() * size;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.bezierCurveTo(size * 0.3, y + 6, size * 0.6, y - 6, size, y + 2);
        ctx.stroke();
      }
      noise(ctx, size, 0.08);
    }, 2);

    const weave = canvasTexture((ctx, size) => {
      const stripe = size / 14;
      for (let i = 0; i < 14; i += 1) {
        ctx.fillStyle = i % 4 === 0 ? "#5d8f7f" : "#e6cf9c";
        ctx.fillRect(i * stripe, 0, stripe, size);
      }
      ctx.globalAlpha = 0.35;
      for (let y = 0; y < size; y += 6) {
        ctx.fillStyle = y % 12 ? "#7a5a3a" : "#f0e2c4";
        ctx.fillRect(0, y, size, 2.4);
      }
      ctx.globalAlpha = 1;
      noise(ctx, size, 0.1);
    }, 1);

    const ground = canvasTexture((ctx, size) => {
      const gradient = ctx.createRadialGradient(
        size / 2,
        size / 2,
        size * 0.12,
        size / 2,
        size / 2,
        size * 0.55,
      );
      gradient.addColorStop(0, "#f7ecd9");
      gradient.addColorStop(0.55, "#efe0c9");
      gradient.addColorStop(1, "#e2cfb2");
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, size, size);
      noise(ctx, size, 0.05);
    }, 1);

    return { mud, plaster, wood, weave, ground };
  }, []);
}

/* ------------------------------------------------------------------ pieces */

function Slab({
  p,
  s,
  map,
  bump,
  ghost,
  dim,
  color = "#ffffff",
  roughness = 0.85,
}: {
  p: XYZ;
  s: XYZ;
  map?: THREE.Texture;
  bump?: THREE.Texture;
  ghost?: boolean;
  dim?: boolean;
  color?: string;
  roughness?: number;
}) {
  return (
    <mesh position={p} castShadow receiveShadow>
      <boxGeometry args={s} />
      <meshStandardMaterial
        color={color}
        map={map}
        bumpMap={bump}
        bumpScale={bump ? 0.035 : 0}
        roughness={roughness}
        metalness={0.02}
        transparent={Boolean(ghost || dim)}
        opacity={ghost ? 0.3 : dim ? 0.42 : 1}
        depthWrite={!ghost}
      />
    </mesh>
  );
}

/** The pencil outline: what an object looks like before anyone has spoken. */
function Outline({ p, s, label }: { p: XYZ; s: XYZ; label?: string }) {
  return (
    <mesh position={p} name={label}>
      <boxGeometry args={s} />
      <meshBasicMaterial
        color="#8d7a63"
        wireframe
        transparent
        opacity={0.55}
        depthWrite={false}
      />
    </mesh>
  );
}

function Bed({
  x,
  z,
  ghost,
  weave,
  wood,
  selected,
  onSelect,
  id,
}: {
  x: number;
  z: number;
  ghost: boolean;
  weave: THREE.Texture;
  wood: THREE.Texture;
  selected: boolean;
  onSelect: (id: string) => void;
  id: string;
}) {
  const legs: XYZ[] = [
    [-0.94, 0.28, -0.4],
    [-0.94, 0.28, 0.4],
    [0.94, 0.28, -0.4],
    [0.94, 0.28, 0.4],
  ];
  return (
    <group
      position={[x, 0, z]}
      onClick={(event: ThreeEvent<MouseEvent>) => {
        event.stopPropagation();
        onSelect(id);
      }}
    >
      <Slab p={[0, 0.5, 0]} s={[2.06, 0.1, 0.98]} map={weave} ghost={ghost} />
      {legs.map((p, i) => (
        <Slab key={i} p={p} s={[0.1, 0.56, 0.1]} map={wood} ghost={ghost} />
      ))}
      <Slab p={[0, 0.44, 0]} s={[2.14, 0.07, 1.06]} map={wood} ghost={ghost} />
      {ghost && <Outline p={[0, 0.5, 0]} s={[2.06, 0.1, 0.98]} />}
      {selected && <Marker size={1.5} />}
    </group>
  );
}

function Marker({ size = 1 }: { size?: number }) {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
      <ringGeometry args={[size * 0.62, size * 0.7, 48]} />
      <meshBasicMaterial color="#b3543a" transparent opacity={0.75} />
    </mesh>
  );
}

function Neem({
  ghost,
  wood,
  selected,
  onSelect,
  id,
}: {
  ghost: boolean;
  wood: THREE.Texture;
  selected: boolean;
  onSelect: (id: string) => void;
  id: string;
}) {
  /* A neem's canopy is thousands of small leaflets, not a few faceted balls.
     Two hundred instanced leaves read as foliage at the demo's distance and
     still draw in one call, which the software renderer in CI needs. */
  const leaves = useMemo(() => {
    const out: { p: XYZ; s: XYZ; r: XYZ }[] = [];
    for (let i = 0; i < 200; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const ring = Math.sqrt(Math.random()) * 1.75;
      const height = 3.0 + Math.random() * 1.9;
      const drop = ring / 1.75;
      out.push({
        p: [
          Math.cos(angle) * ring * (0.85 + Math.random() * 0.3),
          height - drop * 0.5,
          Math.sin(angle) * ring * (0.85 + Math.random() * 0.3),
        ],
        s: [
          0.9 + Math.random() * 0.5,
          0.35 + Math.random() * 0.2,
          0.9 + Math.random() * 0.5,
        ],
        r: [
          Math.random() * Math.PI,
          Math.random() * Math.PI,
          Math.random() * Math.PI,
        ],
      });
    }
    return out;
  }, []);
  return (
    <group
      position={[-2.5, 0, -1.7]}
      onClick={(event: ThreeEvent<MouseEvent>) => {
        event.stopPropagation();
        onSelect(id);
      }}
    >
      <mesh castShadow position={[0, 1.55, 0]}>
        <cylinderGeometry args={[0.13, 0.26, 3.1, 12]} />
        <meshStandardMaterial
          map={wood}
          color="#6f4530"
          roughness={0.92}
          transparent={Boolean(ghost)}
          opacity={ghost ? 0.18 : 1}
        />
      </mesh>
      {[0.9, 2.1, -0.7].map((angle, i) => (
        <mesh
          key={i}
          castShadow
          position={[
            Math.cos(angle) * 0.35,
            2.7 + i * 0.18,
            Math.sin(angle) * 0.35,
          ]}
          rotation={[0, angle, Math.PI / 4]}
        >
          <cylinderGeometry args={[0.05, 0.09, 1.1, 6]} />
          <meshStandardMaterial map={wood} color="#6a412c" roughness={0.9} />
        </mesh>
      ))}
      <Instances limit={200} range={200} castShadow>
        <sphereGeometry args={[0.19, 5, 4]} />
        <meshStandardMaterial
          color="#54763a"
          roughness={0.74}
          flatShading
          transparent={Boolean(ghost)}
          opacity={ghost ? 0.16 : 1}
          depthWrite={!ghost}
        />
        {leaves.map((leaf, i) => (
          <Instance key={i} position={leaf.p} scale={leaf.s} rotation={leaf.r} />
        ))}
      </Instances>
      {ghost && (
        <mesh position={[0, 3.4, 0]}>
          <icosahedronGeometry args={[1.5, 1]} />
          <meshBasicMaterial
            color="#8d7a63"
            wireframe
            transparent
            opacity={0.35}
          />
        </mesh>
      )}
      {selected && <Marker size={2.4} />}
    </group>
  );
}

function Radio({
  ghost,
  wood,
  selected,
  onSelect,
  id,
}: {
  ghost: boolean;
  wood: THREE.Texture;
  selected: boolean;
  onSelect: (id: string) => void;
  id: string;
}) {
  return (
    <group
      position={[2, 0, 1]}
      onClick={(event: ThreeEvent<MouseEvent>) => {
        event.stopPropagation();
        onSelect(id);
      }}
    >
      <Slab p={[0, 0.3, 0]} s={[0.82, 0.52, 0.32]} map={wood} ghost={ghost} />
      <Slab
        p={[-0.14, 0.3, 0.17]}
        s={[0.42, 0.34, 0.02]}
        color="#e7c98f"
        ghost={ghost}
        roughness={0.6}
      />
      <mesh position={[0.25, 0.4, 0.17]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.07, 0.07, 0.04, 20]} />
        <meshStandardMaterial
          color="#2b241b"
          roughness={0.5}
          metalness={0.35}
          transparent={Boolean(ghost)}
          opacity={ghost ? 0.18 : 1}
        />
      </mesh>
      <mesh position={[0.25, 0.2, 0.17]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.05, 0.05, 0.04, 16]} />
        <meshStandardMaterial
          color="#c9a06a"
          roughness={0.45}
          metalness={0.4}
          transparent={Boolean(ghost)}
          opacity={ghost ? 0.18 : 1}
        />
      </mesh>
      {ghost && <Outline p={[0, 0.3, 0]} s={[0.82, 0.52, 0.32]} />}
      {selected && <Marker size={0.8} />}
    </group>
  );
}

/* ------------------------------------------------------------------ camera */

function Controls({ reset, focus }: { reset: number; focus?: PlacedObject }) {
  const { camera, size, invalidate, controls } = useThree();
  const orbit = controls as unknown as {
    target: THREE.Vector3;
    update: () => void;
  } | null;
  useLayoutEffect(() => {
    camera.position
      .set(10.6, 8.4, 15.2)
      .multiplyScalar(Math.max(1, (0.94 * size.height) / size.width));
    camera.lookAt(0, 1.15, 0);
    orbit?.target.set(0, 1.15, 0);
    orbit?.update();
    invalidate();
  }, [camera, reset, size.width, size.height, orbit, invalidate]);

  // Play-the-room speaks one object at a time, so the view travels to it: the
  // viewer should never have to hunt for what is being talked about. The canvas
  // renders on demand, so every step of the move has to ask for a frame.
  useLayoutEffect(() => {
    if (!focus) return;
    const at = [focus.x, 0, focus.z];
    const from = camera.position.clone();
    const fromTarget = orbit
      ? orbit.target.clone()
      : new THREE.Vector3(0, 1.15, 0);
    const toTarget = new THREE.Vector3(at[0], Math.min(1.7, at[1] + 1), at[2]);
    const away = from.clone().sub(fromTarget);
    if (away.lengthSq() < 0.001) away.set(0.6, 0.5, 1);
    const to = toTarget
      .clone()
      .add(away.normalize().multiplyScalar(9.5))
      .setY(4.4);
    const started = performance.now();
    let frame = 0;
    const step = () => {
      const t = window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? 1
        : Math.min(1, (performance.now() - started) / 700);
      const eased = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
      camera.position.lerpVectors(from, to, eased);
      const aim = new THREE.Vector3().lerpVectors(fromTarget, toTarget, eased);
      if (orbit) orbit.target.copy(aim);
      camera.lookAt(aim);
      orbit?.update();
      invalidate();
      if (t < 1) frame = requestAnimationFrame(step);
    };
    step();
    return () => cancelAnimationFrame(frame);
  }, [focus?.id, focus?.x, focus?.z, camera, orbit, invalidate]);
  return (
    <OrbitControls
      makeDefault
      enableDamping={false}
      enablePan={false}
      minDistance={6}
      maxDistance={48}
      maxPolarAngle={1.46}
      target={[0, 1.15, 0]}
    />
  );
}

/* ------------------------------------------------------------------- world */

export default function VoiceWorld({
  objects,
  focus,
  highlight,
  ghostLabel,
  reset,
  described,
  selected,
  onSelect,
}: {
  objects: PlacedObject[];
  focus?: string | null;
  highlight?: Set<string> | null;
  ghostLabel?: string;
  reset: number;
  described: Set<string>;
  selected: string | null;
  onSelect: (id: string | null) => void;
}) {
  const items = objects.map((o) => o.asset);
  const materials = useRoomMaterials();
  const describedCount = (id: string) => described.has(id);

  return (
    <Canvas
      shadows="soft"
      frameloop="demand"
      dpr={[1, 1.5]}
      camera={{ position: [10.6, 8.4, 15.2], fov: 33 }}
      gl={{
        antialias: true,
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 0.98,
      }}
      onPointerMissed={() => onSelect(null)}
    >
      <color attach="background" args={["#f6ece0"]} />
      <fog attach="fog" args={["#f6ece0", 26, 54]} />
      <hemisphereLight args={["#fff1de", "#b98d66", 0.62]} />
      <directionalLight
        castShadow
        position={[6.5, 11, 6]}
        intensity={1.72}
        color="#fff3e0"
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
        shadow-camera-left={-14}
        shadow-camera-right={14}
        shadow-camera-top={14}
        shadow-camera-bottom={-14}
      />
      <directionalLight
        position={[-7, 5, -6]}
        intensity={0.28}
        color="#dfe7ff"
      />

      {items.includes("floor") && (
        <mesh position={[0, -0.125, 0]} receiveShadow>
          <boxGeometry args={[8.5, 0.045, 6.5]} />
          <meshStandardMaterial
            map={materials.mud}
            color="#d8bb95"
            roughness={0.97}
          />
        </mesh>
      )}
      {items.includes("floor") && (
        <group
          onClick={(event: ThreeEvent<MouseEvent>) => {
            event.stopPropagation();
            onSelect("floor-1");
          }}
        >
          <Slab
            p={[0, -0.075, 0]}
            s={catalogue.floor.size}
            map={materials.mud}
            bump={materials.mud}
            ghost={!describedCount("floor-1")}
            dim={!!highlight && !highlight.has("floor-1")}
          />
          {!describedCount("floor-1") && (
            <Outline
              label={ghostLabel}
              p={[0, -0.075, 0]}
              s={catalogue.floor.size}
            />
          )}
          {selected === "floor-1" && <Marker size={3.2} />}
        </group>
      )}

      {items.includes("back") && (
        <group
          onClick={(event: ThreeEvent<MouseEvent>) => {
            event.stopPropagation();
            onSelect("back-1");
          }}
        >
          <Slab
            p={[0, 1, -3]}
            s={catalogue.back.size}
            map={materials.plaster}
            bump={materials.plaster}
            ghost={!describedCount("back-1")}
            dim={!!highlight && !highlight.has("back-1")}
          />
          {!describedCount("back-1") && (
            <Outline
              label={ghostLabel}
              p={[0, 1, -3]}
              s={catalogue.back.size}
            />
          )}
          {selected === "back-1" && <Marker size={2.2} />}
        </group>
      )}

      {([-1, 1] as const).map((x) => {
        const asset = x < 0 ? "left" : "right";
        const id = asset + "-1";
        if (!items.includes(asset)) return null;
        return (
          <group
            key={id}
            onClick={(event: ThreeEvent<MouseEvent>) => {
              event.stopPropagation();
              onSelect(id);
            }}
          >
            <Slab
              p={[4 * x, 1, 0]}
              s={catalogue[asset].size}
              map={materials.plaster}
              bump={materials.plaster}
              ghost={!describedCount(id)}
              dim={!!highlight && !highlight.has(id)}
            />
            {!describedCount(id) && (
              <Outline
                label={ghostLabel}
                p={[4 * x, 1, 0]}
                s={catalogue[asset].size}
              />
            )}
            {selected === id && <Marker size={2.2} />}
          </group>
        );
      })}

      {items.includes("neem") && (
        <Neem
          id="neem-1"
          ghost={!describedCount("neem-1")}
          wood={materials.wood}
          selected={selected === "neem-1"}
          onSelect={onSelect}
        />
      )}

      {objects
        .filter((o) => o.asset === "charpai")
        .map((bed, i) => {
          const id = "charpai-" + (i + 1);
          return (
            <Bed
              key={id}
              id={id}
              x={bed.x}
              z={bed.z}
              ghost={!describedCount(id)}
              weave={materials.weave}
              wood={materials.wood}
              selected={selected === id}
              onSelect={onSelect}
            />
          );
        })}

      {items.includes("radio") && (
        <Radio
          id="radio-1"
          ghost={!describedCount("radio-1")}
          wood={materials.wood}
          selected={selected === "radio-1"}
          onSelect={onSelect}
        />
      )}

      {objects
        .filter(
          (o) =>
            ![
              "floor",
              "back",
              "left",
              "right",
              "radio",
              "neem",
              "charpai",
            ].includes(o.asset),
        )
        .map((o) => (
          <group
            key={o.id}
            position={[o.x, 0, o.z]}
            onClick={(e) => {
              e.stopPropagation();
              if (e.delta < 5) onSelect(o.id);
            }}
          >
            <Artifact item={o}>
              <Outline s={o.size} p={[0, o.size[1] / 2, 0]} />
            </Artifact>
            {selected === o.id && <Marker size={0.8} />}
          </group>
        ))}
      {objects.map((item) => {
        const id = item.id.replace(/^bed-/, "charpai-");
        if (!highlight?.has(id)) return null;
        return (
          <group key={"hl-" + id} position={[item.x, 0, item.z]}>
            <Marker
              size={
                item.asset === "neem" ? 2.4 : item.asset === "floor" ? 3.2 : 1.5
              }
            />
          </group>
        );
      })}
      <ContactShadows
        position={[0, 0.005, 0]}
        opacity={0.42}
        scale={26}
        blur={2.6}
        far={5}
        resolution={256}
        frames={1}
        color="#6b4a2f"
      />

      <Controls
        reset={reset}
        focus={objects.find((o) => o.id.replace(/^bed-/, "charpai-") === focus)}
      />
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -0.14, 0]}
        receiveShadow
      >
        <planeGeometry args={[40, 40]} />
        <meshStandardMaterial map={materials.ground} roughness={0.96} />
      </mesh>
    </Canvas>
  );
}
