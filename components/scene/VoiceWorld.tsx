"use client";
import { Canvas, useThree, type ThreeEvent } from "@react-three/fiber";
import {
  ContactShadows,
  Instance,
  Instances,
  OrbitControls,
  RoundedBox,
} from "@react-three/drei";
import { useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { catalogue } from "../../lib/catalogue";
import type { DemoItem } from "../../lib/placement/markers";
import { MemoryMarker } from "./MemoryMarker";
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

    /* Bark: ridged neem bark. Each ridge is a dark groove with a lit lip beside
       it, because a tree trunk reads by its vertical relief, not by its colour.
       The bump map is this same texture, so the grooves catch the low sun. */
    const bark = canvasTexture((ctx, size) => {
      ctx.fillStyle = "#6b4530";
      ctx.fillRect(0, 0, size, size);
      for (let i = 0; i < 120; i += 1) {
        const x = Math.random() * size;
        const w = 2 + Math.random() * 7;
        const drift = () => (Math.random() - 0.5) * 9;
        /* the groove */
        ctx.strokeStyle = `rgba(${26 + Math.random() * 18},${16 + Math.random() * 12},${10 + Math.random() * 8},${0.5 + Math.random() * 0.4})`;
        ctx.lineWidth = w;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.bezierCurveTo(x + drift(), size * 0.35, x + drift(), size * 0.7, x + drift(), size);
        ctx.stroke();
        /* the lit lip, just to one side of it */
        ctx.strokeStyle = `rgba(${190 + Math.random() * 50},${150 + Math.random() * 40},${112 + Math.random() * 30},${0.18 + Math.random() * 0.22})`;
        ctx.lineWidth = Math.max(1, w * 0.32);
        ctx.beginPath();
        ctx.moveTo(x + w * 0.62, 0);
        ctx.bezierCurveTo(x + w * 0.62 + drift(), size * 0.35, x + w * 0.62 + drift(), size * 0.7, x + w * 0.62 + drift(), size);
        ctx.stroke();
      }
      /* horizontal cracks across the ridges, where the bark splits */
      for (let i = 0; i < 26; i += 1) {
        const y = Math.random() * size;
        const x = Math.random() * size;
        ctx.strokeStyle = "rgba(22,13,8,0.5)";
        ctx.lineWidth = 1 + Math.random() * 2;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + 6 + Math.random() * 16, y + (Math.random() - 0.5) * 5);
        ctx.stroke();
      }
      for (let i = 0; i < 14; i += 1) {
        const x = Math.random() * size;
        const y = Math.random() * size;
        ctx.strokeStyle = "rgba(24,14,9,0.6)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(x, y, 3 + Math.random() * 5, 1.5 + Math.random() * 3, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      noise(ctx, size, 0.16);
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
      gradient.addColorStop(0, "#dcc3a0");
      gradient.addColorStop(0.55, "#d2b895");
      gradient.addColorStop(1, "#c3a684");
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

    /* Bare earth, close up: grains of sand, small stones with a lit side and a
       shadowed side, and a scatter of grit. This is the bump layer under the
       ground, so the floor still has something to catch the light when the
       camera is on top of it. */
    const earth = canvasTexture((ctx, size) => {
      ctx.fillStyle = "#a08a68";
      ctx.fillRect(0, 0, size, size);
      for (let i = 0; i < size * 70; i += 1) {
        const shade = Math.random();
        ctx.fillStyle =
          shade > 0.74
            ? `rgba(255,246,226,${0.12 + Math.random() * 0.3})`
            : shade > 0.42
              ? `rgba(122,98,70,${0.12 + Math.random() * 0.28})`
              : `rgba(62,46,30,${0.08 + Math.random() * 0.22})`;
        ctx.beginPath();
        ctx.arc(Math.random() * size, Math.random() * size, 0.4 + Math.random() * 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
      for (let i = 0; i < 34; i += 1) {
        const x = Math.random() * size;
        const y = Math.random() * size;
        const r = 1.3 + Math.random() * 3;
        ctx.fillStyle = "rgba(48,36,24,0.32)";
        ctx.beginPath();
        ctx.ellipse(x + 0.9, y + 1, r, r * 0.72, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = `rgba(${186 + Math.random() * 46},${172 + Math.random() * 40},${144 + Math.random() * 30},0.92)`;
        ctx.beginPath();
        ctx.ellipse(x, y, r, r * 0.72, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }, 24);

    /* Twine: the diagonal twist of a rope, as a bump map, so each strand of the
       charpai's seat reads as rope rather than as a painted line. */
    const twine = canvasTexture((ctx, size) => {
      ctx.fillStyle = "#808080";
      ctx.fillRect(0, 0, size, size);
      for (let i = -size; i < size * 2; i += 8) {
        ctx.strokeStyle = "rgba(255,255,255,0.55)";
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i + size * 0.55, size);
        ctx.stroke();
        ctx.strokeStyle = "rgba(0,0,0,0.4)";
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(i + 4, 0);
        ctx.lineTo(i + 4 + size * 0.55, size);
        ctx.stroke();
      }
    }, 5);

    /* Grass: a fan of tapering blades drawn once as alpha, so the edge of the
       yard has tufts rather than cones. */
    const blades = (() => {
      const size = 128;
      const canvas = document.createElement("canvas");
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        for (let i = 0; i < 9; i += 1) {
          const baseX = size * 0.5 + (Math.random() - 0.5) * size * 0.34;
          const lean = (Math.random() - 0.5) * size * 0.5;
          const h = size * (0.45 + Math.random() * 0.5);
          const w = size * (0.035 + Math.random() * 0.03);
          const g = ctx.createLinearGradient(0, size, 0, size - h);
          g.addColorStop(0, "#6f8b42");
          g.addColorStop(1, "#a9bf6a");
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.moveTo(baseX - w, size);
          ctx.quadraticCurveTo(baseX - w * 0.4 + lean * 0.5, size - h * 0.6, baseX + lean, size - h);
          ctx.quadraticCurveTo(baseX + w * 0.6 + lean * 0.5, size - h * 0.55, baseX + w, size);
          ctx.closePath();
          ctx.fill();
        }
      }
      const texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      return texture;
    })();

    /* The darkening where a thing meets the ground, drawn once and laid under
       each object, so corners sit down instead of floating. */
    const ao = (() => {
      const size = 128;
      const canvas = document.createElement("canvas");
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        const g = ctx.createRadialGradient(size / 2, size / 2, size * 0.06, size / 2, size / 2, size * 0.5);
        g.addColorStop(0, "rgba(46,30,18,0.62)");
        g.addColorStop(0.5, "rgba(46,30,18,0.3)");
        g.addColorStop(1, "rgba(46,30,18,0)");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, size, size);
      }
      const texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      return texture;
    })();

    return { mud, plaster, wood, weave, ground, bark, grille, earth, twine, blades, ao };
  }, []);
}

/* A soft dark patch where a thing meets the ground: ambient occlusion without
   a post pass, one quad per object. */
function Ao({
  map,
  p,
  s,
  opacity = 0.8,
}: {
  map: THREE.Texture;
  p: XYZ;
  s: [number, number];
  opacity?: number;
}) {
  return (
    <mesh position={p} rotation={[-Math.PI / 2, 0, 0]} renderOrder={1}>
      <planeGeometry args={s} />
      <meshBasicMaterial
        map={map}
        transparent
        depthWrite={false}
        opacity={opacity}
        toneMapped={false}
      />
    </mesh>
  );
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

/* A leaf drawn once, as a silhouette with alpha, so the canopy is made of
   leaves rather than of low-poly balls. A midrib and five pairs of side veins
   are drawn into the same map: they come out as darker lines through the
   instance colour, which is what makes a leaf read as a leaf up close. */
function leafTexture(torn = false) {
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

    /* the midrib */
    ctx.strokeStyle = "rgba(96,96,96,0.55)";
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(size * 0.5, size * 0.07);
    ctx.lineTo(size * 0.5, size * 0.94);
    ctx.stroke();

    /* side veins, thinning as they run out to the edge */
    ctx.lineWidth = 1.1;
    ctx.strokeStyle = "rgba(120,120,120,0.42)";
    for (let i = 1; i <= 5; i += 1) {
      const y = size * (0.1 + i * 0.15);
      const spread = size * (0.34 - i * 0.045);
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(size * 0.5, y);
        ctx.quadraticCurveTo(
          size * 0.5 + side * spread * 0.6,
          y + size * 0.04,
          size * 0.5 + side * spread,
          y + size * 0.09,
        );
        ctx.stroke();
      }
    }

    /* A few leaves are past their best: a notch out of one edge, and a dry
       patch, so the canopy is not uniformly perfect. */
    if (torn) {
      ctx.globalCompositeOperation = "destination-out";
      ctx.beginPath();
      ctx.ellipse(size * (0.76 + Math.random() * 0.1), size * (0.3 + Math.random() * 0.4), size * 0.13, size * 0.09, 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalCompositeOperation = "source-over";
      ctx.fillStyle = "rgba(150,120,60,0.45)";
      ctx.beginPath();
      ctx.ellipse(size * 0.42, size * (0.6 + Math.random() * 0.2), size * 0.1, size * 0.07, -0.4, 0, Math.PI * 2);
      ctx.fill();
    }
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
    <group name={label}>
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

/* The charpai's seat, as actual rope: fifteen strands running the long way and
   eight running across, each one sagging between the rails and each one riding
   over or under its neighbour. The gaps between the strands are real gaps, so
   the low sun draws stripes on the ground under the cot and the seat is a woven
   thing rather than a picture of one. */
function weaveGeometry(sag: number) {
  const W = 2.0;
  const D = 0.92;
  const R = 0.036;
  const teal = new THREE.Color("#4f7f70");
  const cream = new THREE.Color("#cbb083");
  const parts: THREE.BufferGeometry[] = [];
  const strand = (points: THREE.Vector3[], colour: THREE.Color) => {
    const curve = new THREE.CatmullRomCurve3(points);
    const geometry = new THREE.TubeGeometry(curve, 16, R, 6, false);
    const count = geometry.attributes.position.count;
    const colours = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      colours[i * 3] = colour.r;
      colours[i * 3 + 1] = colour.g;
      colours[i * 3 + 2] = colour.b;
    }
    geometry.setAttribute("color", new THREE.BufferAttribute(colours, 3));
    parts.push(geometry);
  };
  for (let i = 0; i < 20; i += 1) {
    const z = -D / 2 + (i / 19) * D;
    /* a strand at the rail has less room to sag than one in the middle */
    const edge = 1 - 0.35 * Math.abs(z / (D / 2)) ** 2;
    const points: THREE.Vector3[] = [];
    for (let j = 0; j <= 12; j += 1) {
      const t = j / 12;
      points.push(
        new THREE.Vector3(-W / 2 + t * W, -sag * Math.sin(Math.PI * t) * edge, z),
      );
    }
    strand(points, cream);
  }
  for (let i = 0; i < 12; i += 1) {
    const x = -W / 2 + 0.07 + (i / 11) * (W - 0.14);
    const points: THREE.Vector3[] = [];
    for (let j = 0; j <= 12; j += 1) {
      const t = j / 12;
      const over = Math.cos((i + j) * Math.PI) > 0 ? 1 : -1;
      points.push(
        new THREE.Vector3(
          x,
          -sag * 0.8 * Math.sin(Math.PI * t) + over * R * 0.55,
          -D / 2 + t * D,
        ),
      );
    }
    strand(points, i % 3 === 1 ? teal : cream);
  }
  return mergeGeometries(parts, false) as THREE.BufferGeometry;
}

function Weave({
  map,
  sag,
  ghost,
}: {
  map: THREE.Texture;
  sag: number;
  ghost: boolean;
}) {
  const geometry = useMemo(() => weaveGeometry(sag), [sag]);
  return (
    <mesh geometry={geometry} position={[0, 0.53, 0]} castShadow>
      <meshStandardMaterial
        vertexColors
        bumpMap={map}
        bumpScale={0.02}
        roughness={0.9}
        metalness={0}
        transparent={ghost}
        opacity={ghost ? 0.3 : 1}
        depthWrite={!ghost}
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
  ao,
  selected,
  onSelect,
  id,
}: {
  x: number;
  z: number;
  ghost: boolean;
  weave: THREE.Texture;
  wood: THREE.Texture;
  ao: THREE.Texture;
  selected: boolean;
  onSelect: (id: string) => void;
  id: string;
}) {
  const legs: XYZ[] = [
    [-0.94, 0.25, -0.4],
    [-0.94, 0.25, 0.4],
    [0.94, 0.25, -0.4],
    [0.94, 0.25, 0.4],
  ];
  /* A charpai is four rails and four legs with the rope strung between them.
     There is no board under the seat: the ground shows through the rope, and
     nothing can poke up through it and read as a hole. */
  const rails: { p: XYZ; s: XYZ }[] = [
    { p: [0, 0.5, -0.48], s: [2.14, 0.09, 0.1] },
    { p: [0, 0.5, 0.48], s: [2.14, 0.09, 0.1] },
    { p: [-1.02, 0.5, 0], s: [0.1, 0.09, 1.06] },
    { p: [1.02, 0.5, 0], s: [0.1, 0.09, 1.06] },
  ];
  return (
    <group
      position={[x, 0, z]}
      onClick={(event: ThreeEvent<MouseEvent>) => {
        event.stopPropagation();
        onSelect(id);
      }}
    >
      <Ao map={ao} p={[0, 0.014, 0]} s={[2.7, 1.5]} opacity={0.7} />
      <Weave map={weave} sag={0.05} ghost={ghost} />
      {legs.map((p, i) => (
        <Slab key={i} p={p} s={[0.1, 0.5, 0.1]} map={wood} ghost={ghost} />
      ))}
      {rails.map((rail, i) => (
        <Slab key={"rail" + i} p={rail.p} s={rail.s} map={wood} ghost={ghost} />
      ))}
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
  ao,
  selected,
  onSelect,
  id,
}: {
  ghost: boolean;
  wood: THREE.Texture;
  bark: THREE.Texture;
  ao: THREE.Texture;
  selected: boolean;
  onSelect: (id: string) => void;
  id: string;
}) {
  /* A neem's canopy is thousands of small leaflets, not a few faceted balls.
     Two hundred instanced leaves read as foliage at the demo's distance and
     still draw in one call, which the software renderer in CI needs. */
  const leafMap = useMemo(() => leafTexture(), []);
  const damagedMap = useMemo(() => leafTexture(true), []);
  const shades = [
    "#2f4a22",
    "#3b5a28",
    "#47682e",
    "#547434",
    "#293f1e",
    "#5f8038",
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
  const damaged = useMemo(() => {
    const out: { p: XYZ; s: XYZ; r: XYZ }[] = [];
    for (let i = 0; i < 26; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const ring = Math.sqrt(Math.random()) * 1.8;
      out.push({
        p: [
          Math.cos(angle) * ring,
          3.1 + Math.random() * 1.8 - (ring / 1.8) * 0.5,
          Math.sin(angle) * ring,
        ],
        s: [
          0.8 + Math.random() * 0.5,
          0.8 + Math.random() * 0.5,
          0.8 + Math.random() * 0.5,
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
      <Ao map={ao} p={[0, 0.012, 0]} s={[3.2, 3.2]} opacity={0.55} />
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
      {/* The root flare: a neem does not meet the ground as a post. The trunk
          widens into a skirt of bark and four roots run out from it, so the
          tree sits in the earth instead of standing on it. */}
      <mesh castShadow receiveShadow position={[0, 0.2, 0]}>
        <cylinderGeometry args={[0.3, 0.74, 0.44, 20, 1]} />
        <meshStandardMaterial
          map={bark}
          bumpMap={bark}
          bumpScale={0.09}
          color="#93684a"
          roughness={0.95}
          transparent={Boolean(ghost)}
          opacity={ghost ? 0.18 : 1}
        />
      </mesh>
      {[0.35, 1.9, 3.4, 4.8].map((angle, i) => (
        <mesh
          key={"root" + i}
          castShadow
          position={[Math.cos(angle) * 0.52, 0.06, Math.sin(angle) * 0.52]}
          rotation={[0, -angle, Math.PI / 2.32]}
        >
          <cylinderGeometry args={[0.045, 0.13, 0.66, 7]} />
          <meshStandardMaterial
            map={bark}
            bumpMap={bark}
            bumpScale={0.07}
            color="#67432c"
            roughness={0.96}
            transparent={Boolean(ghost)}
            opacity={ghost ? 0.18 : 1}
          />
        </mesh>
      ))}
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
      {/* Thin leaves with the sun behind them go a lit yellow-green. The
          emissive tint stands in for that translucency: it costs nothing, and
          it is what stops a canopy in backlight from going to mud. */}
      <Instances limit={220} range={220} castShadow>
        <planeGeometry args={[0.46, 0.62]} />
        <meshStandardMaterial
          map={leafMap}
          alphaTest={0.45}
          side={THREE.DoubleSide}
          roughness={0.66}
          metalness={0}
          emissive="#6d8a2c"
          emissiveIntensity={0.19}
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
      {/* A few leaves are torn or going over: browner, smaller, one edge bitten
          out. They are what makes the canopy look grown rather than generated. */}
      <Instances limit={30} range={30} castShadow>
        <planeGeometry args={[0.42, 0.58]} />
        <meshStandardMaterial
          map={damagedMap}
          alphaTest={0.45}
          side={THREE.DoubleSide}
          roughness={0.82}
          metalness={0}
          emissive="#6b5522"
          emissiveIntensity={0.07}
          transparent={Boolean(ghost)}
          opacity={ghost ? 0.18 : 1}
        />
        {damaged.map((leaf, i) => (
          <Instance
            key={i}
            position={leaf.p}
            scale={leaf.s}
            rotation={leaf.r}
            color={["#7d6a34", "#8a6f3a", "#6b5a2c"][i % 3]}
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
  position,
  ghost,
  grille,
  ao,
  selected,
  onSelect,
  id,
}: {
  ghost: boolean;
  position: XYZ;
  grille: THREE.Texture;
  ao: THREE.Texture;
  selected: boolean;
  onSelect: (id: string) => void;
  id: string;
}) {
  return (
    <group
      position={position}
      onClick={(event: ThreeEvent<MouseEvent>) => {
        event.stopPropagation();
        onSelect(id);
      }}
    >
      <Ao map={ao} p={[0, 0.013, 0]} s={[1.3, 0.9]} opacity={0.75} />
      {/* A moulded case, not a box: the rounded edge is what gives a plastic
          set its highlight, and the clear coat is the sheen of old bakelite. */}
      <RoundedBox
        args={[0.82, 0.52, 0.32]}
        radius={0.045}
        smoothness={3}
        position={[0, 0.3, 0]}
        castShadow
        receiveShadow
      >
        <meshPhysicalMaterial
          color="#6b3a2b"
          roughness={0.34}
          metalness={0.04}
          clearcoat={0.55}
          clearcoatRoughness={0.32}
          transparent={Boolean(ghost)}
          opacity={ghost ? 0.3 : 1}
        />
      </RoundedBox>

      {/* The grille sits in a hole, not on the surface: a dark cavity, the
          cloth across the back of it, and brass bars in front, so the front
          has depth and a shadow of its own. */}
      <mesh position={[-0.15, 0.3, 0.12]}>
        <boxGeometry args={[0.46, 0.38, 0.16]} />
        <meshStandardMaterial color="#17100c" roughness={0.95} />
      </mesh>
      <mesh position={[-0.15, 0.3, 0.155]}>
        <planeGeometry args={[0.42, 0.34]} />
        <meshStandardMaterial
          map={grille}
          color="#d8bf8c"
          roughness={0.85}
          transparent={Boolean(ghost)}
          opacity={ghost ? 0.18 : 1}
        />
      </mesh>
      {[-0.135, -0.09, -0.045, 0, 0.045, 0.09, 0.135].map((x, i) => (
        <mesh key={"bar" + i} position={[-0.15 + x, 0.3, 0.168]} castShadow>
          <boxGeometry args={[0.012, 0.34, 0.014]} />
          <meshStandardMaterial
            color="#b08d4e"
            roughness={0.36}
            metalness={0.85}
            transparent={Boolean(ghost)}
            opacity={ghost ? 0.18 : 1}
          />
        </mesh>
      ))}
      {/* Brass tuning dial, turned so it faces the room, with a pointer. */}
      <mesh position={[0.25, 0.41, 0.17]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.072, 0.072, 0.05, 24]} />
        <meshStandardMaterial
          color="#c9a227"
          roughness={0.18}
          metalness={1}
          transparent={Boolean(ghost)}
          opacity={ghost ? 0.18 : 1}
        />
      </mesh>
      <mesh position={[0.25, 0.41, 0.196]} rotation={[0, 0, 0.6]}>
        <boxGeometry args={[0.006, 0.05, 0.006]} />
        <meshStandardMaterial color="#3a2a12" roughness={0.6} metalness={0.3} />
      </mesh>
      <mesh position={[0.25, 0.19, 0.17]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.052, 0.052, 0.05, 20]} />
        <meshStandardMaterial
          color="#c9a227"
          roughness={0.26}
          metalness={1}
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

function Controls({ reset, focus }: { reset: number; focus?: DemoItem }) {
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
    /* The opening view scales with the viewport so a phone still shows the
       whole room. The move has to use the same factor, or a phone arrives at
       the object about twice as close as a desktop does and the canopy fills
       the screen. */
    const reach = Math.max(1, (0.94 * size.height) / size.width);
    const tall = focus.asset === "neem";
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
  }, [focus?.id, focus?.asset, focus?.x, focus?.z, reset, camera, orbit, invalidate, size.width, size.height]);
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

/* ------------------------------------------------------------------- sky */

/* A real sky as the environment. A vertical gradient with a warm band at the
   horizon and the earth's own bounce underneath, run through three's PMREM, so
   brass picks up sky on its top and warm ground underneath instead of a flat
   grey ambient. This is the cheapest honest way to make metal and plastic look
   like they are in a place. */
function SkyRig() {
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);
  useLayoutEffect(() => {
    const width = 32;
    const height = 128;
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const sky = ctx.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, "#9dc2e6");
    sky.addColorStop(0.34, "#cddfec");
    sky.addColorStop(0.47, "#f4e4c9");
    sky.addColorStop(0.53, "#c6a276");
    sky.addColorStop(1, "#6b4c31");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);
    const sun = ctx.createRadialGradient(
      width * 0.72,
      height * 0.28,
      0,
      width * 0.72,
      height * 0.28,
      width * 0.6,
    );
    sun.addColorStop(0, "rgba(255,238,200,0.95)");
    sun.addColorStop(1, "rgba(255,238,200,0)");
    ctx.fillStyle = sun;
    ctx.fillRect(0, 0, width, height);
    const texture = new THREE.CanvasTexture(canvas);
    texture.mapping = THREE.EquirectangularReflectionMapping;
    texture.colorSpace = THREE.SRGBColorSpace;
    const pmrem = new THREE.PMREMGenerator(gl);
    const env = pmrem.fromEquirectangular(texture).texture;
    scene.environment = env;
    scene.environmentIntensity = 0.5;
    texture.dispose();
    pmrem.dispose();
    return () => {
      scene.environment = null;
      env.dispose();
    };
  }, [gl, scene]);
  return null;
}

/* The edge of the yard: stones and grass tufts where the floor meets the walls,
   so the ground is not a clean plane. Kept to the edges, because the middle of
   the room has to stay readable for the mechanic. */
function GroundDetail({ blades }: { blades: THREE.Texture }) {
  const stones = useMemo(() => {
    const out: { p: XYZ; s: XYZ; r: XYZ }[] = [];
    for (let i = 0; i < 12; i += 1) {
      const alongX = Math.random() > 0.5;
      const sign = Math.random() > 0.5 ? 1 : -1;
      const x = alongX ? sign * (3.0 + Math.random() * 0.85) : (Math.random() - 0.5) * 7.6;
      const z = alongX ? (Math.random() - 0.5) * 5.6 : sign * (2.2 + Math.random() * 0.6);
      const s = 0.08 + Math.random() * 0.11;
      out.push({
        p: [x, s * 0.35, z],
        s: [s, s * 0.55, s * 0.85],
        r: [Math.random() * 0.6, Math.random() * Math.PI, Math.random() * 0.6],
      });
    }
    return out;
  }, []);
  const tufts = useMemo(() => {
    const out: { p: XYZ; s: number; r: number }[] = [];
    for (let i = 0; i < 12; i += 1) {
      const alongX = Math.random() > 0.5;
      const sign = Math.random() > 0.5 ? 1 : -1;
      const x = alongX ? sign * (4.15 + Math.random() * 0.5) : (Math.random() - 0.5) * 8.6;
      const z = alongX ? (Math.random() - 0.5) * 6.4 : sign * (3.15 + Math.random() * 0.4);
      out.push({ p: [x, 0.13, z], s: 0.6 + Math.random() * 0.35, r: Math.random() * Math.PI });
    }
    return out;
  }, []);
  return (
    <group>
      <Instances limit={30} range={30} castShadow>
        <icosahedronGeometry args={[1, 0]} />
        <meshStandardMaterial roughness={0.92} metalness={0} />
        {stones.map((stone, i) => (
          <Instance
            key={i}
            position={stone.p}
            scale={stone.s}
            rotation={stone.r}
            color={["#9a8a70", "#b0a086", "#7d6d58", "#a3927a"][i % 4]}
          />
        ))}
      </Instances>
      <Instances limit={16} range={16}>
        <planeGeometry args={[0.42, 0.36]} />
        <meshStandardMaterial
          map={blades}
          alphaTest={0.4}
          side={THREE.DoubleSide}
          roughness={0.85}
          metalness={0}
        />
        {tufts.map((tuft, i) => (
          <Instance
            key={i}
            position={tuft.p}
            scale={[tuft.s, tuft.s, tuft.s]}
            rotation={[0, tuft.r, 0]}
          />
        ))}
      </Instances>
    </group>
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
  objects: DemoItem[];
  focus?: string | null;
  highlight?: Set<string> | null;
  ghostLabel?: string;
  reset: number;
  described: Set<string>;
  selected: string | null;
  onSelect: (id: string | null) => void;
}) {
  const items = objects.map((o) => o.asset);
  const radio = objects.find((o) => o.asset === "radio");
  const materials = useRoomMaterials();
  const describedCount = (id: string) => described.has(id);

  return (
    <Canvas
      shadows="variance"
      frameloop="demand"
      dpr={[1, 1.5]}
      camera={{ position: [10.6, 8.4, 15.2], fov: 33 }}
      gl={{
        antialias: true,
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.0,
      }}
      onPointerMissed={() => onSelect(null)}
    >
      <color attach="background" args={["#efe2d0"]} />
      <fog attach="fog" args={["#efe1cb", 26, 62]} />
      <SkyRig />
      <hemisphereLight args={["#fff3e2", "#a87f57", 0.33]} />
      {/* A low evening sun, so shadows are long enough to read the room's
          shapes, with a soft edge and a cool sky bounce on the shaded side. */}
      <directionalLight
        castShadow
        position={[7.5, 7.4, 5.5]}
        intensity={2.7}
        color="#ffe7c2"
        shadow-mapSize={[2048, 2048]}
        shadow-radius={5}
        shadow-blurSamples={12}
        shadow-bias={-0.00035}
        shadow-normalBias={0.055}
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
            bump={materials.earth}
            ghost={!describedCount("floor-1")}
            dim={!!highlight && !highlight.has("floor-1")}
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
            dim={!!highlight && !highlight.has("back-1")}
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
              dim={!!highlight && !highlight.has(id)}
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
          ao={materials.ao}
          selected={selected === "neem-1"}
          onSelect={onSelect}
        />
      )}

      {objects
        .filter((o) => o.asset === "charpai")
        .map((bed) => {
          const id = bed.id.replace(/^bed-/, "charpai-");
          return (
            <Bed
              key={id}
              id={id}
              x={bed.x}
              z={bed.z}
              ghost={!describedCount(id)}
              weave={materials.twine}
              wood={materials.wood}
              ao={materials.ao}
              selected={selected === id}
              onSelect={onSelect}
            />
          );
        })}

      {radio && (
        <Radio
          position={[radio.x, 0, radio.z]}
          id="radio-1"
          ghost={!describedCount("radio-1")}
          grille={materials.grille}
          ao={materials.ao}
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
            {o.asset === "marker" ? (
              <MemoryMarker label={o.label} />
            ) : described.has(o.id) ? (
              <Artifact item={o}>
                <Outline s={o.size} p={[0, o.size[1] / 2, 0]} />
              </Artifact>
            ) : (
              <Outline label={ghostLabel} s={o.size} p={[0, o.size[1] / 2, 0]} />
            )}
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
      {items.includes("floor") && <GroundDetail blades={materials.blades} />}

      <ContactShadows
        position={[0, 0.005, 0]}
        opacity={0.24}
        scale={26}
        blur={3.4}
        far={5}
        resolution={256}
        frames={1}
        color="#6b4a2f"
      />

      <Controls reset={reset} focus={objects.find((o) => o.id.replace(/^bed-/, "charpai-") === focus)} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.14, 0]} receiveShadow>
        <planeGeometry args={[160, 160]} />
        <meshStandardMaterial
          map={materials.ground}
          color="#c9a97f"
          bumpMap={materials.earth}
          bumpScale={0.09}
          roughness={0.96}
        />
      </mesh>
    </Canvas>
  );
}
