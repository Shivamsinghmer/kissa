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
import { catalogue } from "../lib/catalogue";
import { positions } from "../lib/voices";
import type { Scene } from "../lib/scene";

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
        ctx.bezierCurveTo(
          x + 8,
          size * 0.3,
          x - 6,
          size * 0.7,
          x + 3,
          size,
        );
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

    /* Bark: vertical striations and a few knots, so the trunk is not a smooth
       cylinder with a wood photo on it. */
    const bark = canvasTexture((ctx, size) => {
      ctx.fillStyle = "#5d3a26";
      ctx.fillRect(0, 0, size, size);
      for (let i = 0; i < 160; i += 1) {
        const x = Math.random() * size;
        const w = 1 + Math.random() * 5;
        ctx.strokeStyle = `rgba(${30 + Math.random() * 40},${18 + Math.random() * 24},${12 + Math.random() * 16},${0.25 + Math.random() * 0.5})`;
        ctx.lineWidth = w;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.bezierCurveTo(
          x + 4 - Math.random() * 8,
          size * 0.35,
          x - 4 + Math.random() * 8,
          size * 0.7,
          x + 2 - Math.random() * 4,
          size,
        );
        ctx.stroke();
      }
      for (let i = 0; i < 14; i += 1) {
        const x = Math.random() * size;
        const y = Math.random() * size;
        ctx.strokeStyle = "rgba(24,14,9,0.55)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(x, y, 3 + Math.random() * 5, 1.5 + Math.random() * 3, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      noise(ctx, size, 0.14);
    }, 3);

    const ground = canvasTexture((ctx, size) => {
      const gradient = ctx.createRadialGradient(
        size / 2,
        size / 2,
        size * 0.12,
        size / 2,
        size / 2,
        size * 0.55,
      );
      gradient.addColorStop(0, "#efe2c9");
      gradient.addColorStop(0.55, "#e6d4b6");
      gradient.addColorStop(1, "#d8c3a2");
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, size, size);
      for (let i = 0; i < 60; i += 1) {
        const x = Math.random() * size;
        const y = Math.random() * size;
        const r = 6 + Math.random() * 40;
        const warm = Math.random() > 0.5;
        ctx.fillStyle = warm
          ? `rgba(198,168,124,${0.05 + Math.random() * 0.1})`
          : `rgba(168,140,102,${0.05 + Math.random() * 0.1})`;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
      const worn = ctx.createRadialGradient(
        size * 0.42,
        size * 0.55,
        size * 0.02,
        size * 0.42,
        size * 0.55,
        size * 0.22,
      );
      worn.addColorStop(0, "rgba(150,120,84,0.32)");
      worn.addColorStop(1, "rgba(150,120,84,0)");
      ctx.fillStyle = worn;
      ctx.fillRect(0, 0, size, size);
      noise(ctx, size, 0.12);
    }, 4);

    /* A speaker cloth: a warm weave with holes punched through it. */
    const grille = canvasTexture((ctx, size) => {
      ctx.fillStyle = "#e3c795";
      ctx.fillRect(0, 0, size, size);
      ctx.fillStyle = "rgba(90,62,34,0.55)";
      for (let y = 4; y < size; y += 9) {
        for (let x = 4; x < size; x += 9) {
          ctx.beginPath();
          ctx.arc(x, y, 2.4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      noise(ctx, size, 0.08);
    }, 1);

    return { mud, plaster, wood, weave, ground, bark, grille };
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
        transparent={Boolean(ghost)}
        opacity={ghost ? 0.3 : dim ? 0.42 : 1}
        depthWrite={!ghost}
      />
    </mesh>
  );
}

/* A leaf drawn once, as a silhouette with alpha, so the canopy is made of
   leaves rather than of low-poly balls. */
function leafTexture() {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.moveTo(size * 0.5, size * 0.04);
    ctx.quadraticCurveTo(size * 0.99, size * 0.44, size * 0.5, size * 0.97);
    ctx.quadraticCurveTo(size * 0.01, size * 0.44, size * 0.5, size * 0.04);
    ctx.fill();
    ctx.strokeStyle = "rgba(120,120,120,0.45)";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(size * 0.5, size * 0.1);
    ctx.lineTo(size * 0.5, size * 0.9);
    ctx.stroke();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** The pencil outline: what an object looks like before anyone has spoken. */
function Outline({
  p,
  s,
  label,
}: {
  p: XYZ;
  s: XYZ;
  label?: string;
}) {
  return (
    <group>
      <mesh position={p}>
        <boxGeometry args={s} />
        <meshBasicMaterial
          color="#8d7a63"
          wireframe
          transparent
          opacity={0.55}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}

/* The cot's weave, with the sag a rope charpai has after a few years. */
function Weave({
  map,
  sag,
  ghost,
}: {
  map: THREE.Texture;
  sag: number;
  ghost: boolean;
}) {
  const geometry = useMemo(() => {
    const plane = new THREE.PlaneGeometry(2.02, 0.94, 18, 9);
    const position = plane.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < position.count; i += 1) {
      const x = position.getX(i) / 1.01;
      const y = position.getY(i) / 0.47;
      position.setZ(i, -(1 - x * x) * (1 - y * y) * sag);
    }
    plane.computeVertexNormals();
    return plane;
  }, [sag]);
  return (
    <mesh
      geometry={geometry}
      position={[0, 0.52, 0]}
      rotation={[-Math.PI / 2, 0, 0]}
      castShadow
      receiveShadow
    >
      <meshStandardMaterial
        map={map}
        bumpMap={map}
        bumpScale={0.04}
        roughness={0.92}
        metalness={0}
        side={THREE.DoubleSide}
        transparent={ghost}
        opacity={ghost ? 0.3 : 1}
        depthWrite={!ghost}
      />
    </mesh>
  );
}

function Bed({
  z,
  ghost,
  weave,
  wood,
  selected,
  onSelect,
  id,
}: {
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
      position={[-1.5, 0, z]}
      onClick={(event: ThreeEvent<MouseEvent>) => {
        event.stopPropagation();
        onSelect(id);
      }}
    >
      <Weave map={weave} sag={0.07} ghost={ghost} />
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
  bark,
  selected,
  onSelect,
  id,
}: {
  ghost: boolean;
  wood: THREE.Texture;
  bark: THREE.Texture;
  selected: boolean;
  onSelect: (id: string) => void;
  id: string;
}) {
  /* A neem's canopy is thousands of small leaflets, not a few faceted balls.
     Two hundred instanced leaves read as foliage at the demo's distance and
     still draw in one call, which the software renderer in CI needs. */
  const leafMap = useMemo(() => leafTexture(), []);
  const shades = [
    "#3f5f2f",
    "#4e7136",
    "#5c7f3c",
    "#6f8b42",
    "#38512a",
    "#7c9a48",
  ];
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
          0.85 + Math.random() * 0.6,
          0.85 + Math.random() * 0.6,
          0.85 + Math.random() * 0.6,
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
      <mesh castShadow position={[0, 1.55, 0]} rotation={[0, 0, 0.045]}>
        <cylinderGeometry args={[0.12, 0.29, 3.1, 18]} />
        <meshStandardMaterial
          map={bark}
          bumpMap={bark}
          bumpScale={0.06}
          color="#7a5238"
          roughness={0.94}
          transparent={Boolean(ghost)}
          opacity={ghost ? 0.18 : 1}
        />
      </mesh>
      {[0.9, 2.1, -0.7].map((angle, i) => (
        <mesh
          key={i}
          castShadow
          position={[Math.cos(angle) * 0.35, 2.7 + i * 0.18, Math.sin(angle) * 0.35]}
          rotation={[0, angle, Math.PI / 4]}
        >
          <cylinderGeometry args={[0.05, 0.09, 1.1, 6]} />
          <meshStandardMaterial map={wood} color="#6a412c" roughness={0.9} />
        </mesh>
      ))}
      <Instances limit={220} range={220} castShadow>
        <planeGeometry args={[0.46, 0.62]} />
        <meshStandardMaterial
          map={leafMap}
          alphaTest={0.45}
          side={THREE.DoubleSide}
          roughness={0.68}
          metalness={0}
          transparent={Boolean(ghost)}
          opacity={ghost ? 0.18 : 1}
        />
        {leaves.map((leaf, i) => (
          <Instance
            key={i}
            position={leaf.p}
            scale={leaf.s}
            rotation={leaf.r}
            color={shades[i % shades.length]}
          />
        ))}
      </Instances>
      {ghost && (
        <mesh position={[0, 3.4, 0]}>
          <icosahedronGeometry args={[1.5, 1]} />
          <meshBasicMaterial color="#8d7a63" wireframe transparent opacity={0.35} />
        </mesh>
      )}
      {selected && <Marker size={2.4} />}
    </group>
  );
}

function Radio({
  ghost,
  wood,
  grille,
  selected,
  onSelect,
  id,
}: {
  ghost: boolean;
  wood: THREE.Texture;
  grille: THREE.Texture;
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
      {/* The speaker grille: a cloth with holes, so the front is not a slab. */}
      <mesh position={[-0.14, 0.3, 0.185]}>
        <planeGeometry args={[0.4, 0.32]} />
        <meshStandardMaterial
          map={grille}
          color="#e9d3a4"
          roughness={0.78}
          transparent={Boolean(ghost)}
          opacity={ghost ? 0.18 : 1}
        />
      </mesh>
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

function Controls({ reset, focus }: { reset: number; focus: string | null }) {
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
  }, [camera, reset, size.width, size.height]);

  // Play-the-room speaks one object at a time, so the view travels to it: the
  // viewer should never have to hunt for what is being talked about. The canvas
  // renders on demand, so every step of the move has to ask for a frame.
  useLayoutEffect(() => {
    if (!focus) return;
    const at = positions[focus];
    if (!at) return;
    /* The opening view scales with the viewport so a phone still shows the
       whole room. The move has to use the same factor, or a phone arrives at
       the object about twice as close as a desktop does and the canopy fills
       the screen. */
    const reach = Math.max(1, (0.94 * size.height) / size.width);
    const tall = focus.startsWith("neem");
    const from = camera.position.clone();
    const fromTarget = orbit
      ? orbit.target.clone()
      : new THREE.Vector3(0, 1.15, 0);
    const toTarget = new THREE.Vector3(
      at[0],
      at[1] + (tall ? 2.4 : 1),
      at[2],
    );
    const away = from.clone().sub(fromTarget);
    if (away.lengthSq() < 0.001) away.set(0.6, 0.5, 1);
    const to = toTarget
      .clone()
      .add(away.normalize().multiplyScalar(9.5 * reach))
      .setY(4.4 * reach);
    const started = performance.now();
    let frame = 0;
    const step = () => {
      const t = Math.min(1, (performance.now() - started) / 700);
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
  }, [focus, camera, orbit, invalidate, size.width, size.height]);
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

export default function World({
  items,
  reset,
  described,
  selected,
  onSelect,
  highlight,
  ghostLabel,
  focus,
}: {
  items: Scene;
  reset: number;
  described: Set<string>;
  selected: string | null;
  onSelect: (id: string | null) => void;
  highlight?: Set<string> | null;
  ghostLabel?: string;
  focus?: string | null;
}) {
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
        toneMappingExposure: 1.04,
      }}
      onPointerMissed={() => onSelect(null)}
    >
      <color attach="background" args={["#f6ece0"]} />
      <fog attach="fog" args={["#f6ece0", 26, 54]} />
      <hemisphereLight args={["#fff3e2", "#a87f57", 0.7]} />
      {/* A low evening sun, so shadows are long enough to read the room's
          shapes, with a soft edge and a cool sky bounce on the shaded side. */}
      <directionalLight
        castShadow
        position={[7.5, 7.4, 5.5]}
        intensity={2.15}
        color="#ffeccd"
        shadow-mapSize={[2048, 2048]}
        shadow-radius={4}
        shadow-bias={-0.00035}
        shadow-normalBias={0.022}
        shadow-camera-left={-16}
        shadow-camera-right={16}
        shadow-camera-top={16}
        shadow-camera-bottom={-16}
      />
      <directionalLight position={[-8, 4.5, -6]} intensity={0.34} color="#d9e4ff" />
      <directionalLight position={[0, 2.2, 9]} intensity={0.16} color="#ffd9ad" />


      {items.includes("floor") && (
        <mesh position={[0, -0.125, 0]} receiveShadow>
          <boxGeometry args={[8.5, 0.045, 6.5]} />
          <meshStandardMaterial map={materials.mud} color="#d8bb95" roughness={0.97} />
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
          />
          {!describedCount("floor-1") && (
            <Outline p={[0, -0.075, 0]} s={catalogue.floor.size} label={ghostLabel} />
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
          />
          {!describedCount("back-1") && (
            <Outline p={[0, 1, -3]} s={catalogue.back.size} label={ghostLabel} />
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
            />
            {!describedCount(id) && (
              <Outline p={[4 * x, 1, 0]} s={catalogue[asset].size} label={ghostLabel} />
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
          bark={materials.bark}
          selected={selected === "neem-1"}
          onSelect={onSelect}
        />
      )}

      {items
        .filter((asset) => asset === "charpai")
        .map((_, i) => {
          const id = "charpai-" + (i + 1);
          return (
            <Bed
              key={id}
              id={id}
              z={i * 1.75}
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
          grille={materials.grille}
          selected={selected === "radio-1"}
          onSelect={onSelect}
        />
      )}

      {highlight &&
        [...highlight].map((id) => {
          const at = positions[id];
          if (!at) return null;
          const size = id.startsWith("neem") ? 2.4 : id.startsWith("floor") ? 3.2 : 1.5;
          return (
            <group key={"hl-" + id} position={at}>
              <Marker size={size} />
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

      <Controls reset={reset} focus={focus ?? null} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.14, 0]} receiveShadow>
        <planeGeometry args={[40, 40]} />
        <meshStandardMaterial map={materials.ground} roughness={0.96} />
      </mesh>
    </Canvas>
  );
}
