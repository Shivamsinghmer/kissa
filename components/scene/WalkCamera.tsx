import { useFrame, useThree } from "@react-three/fiber";
import { useReducedMotion } from "./useReducedMotion";
import { useEffect, useRef, useMemo, type RefObject } from "react";
import { MathUtils, PerspectiveCamera } from "three";
import type { Encounter as PlacedObject } from "../../lib/placement/walk";
import { stairPoint, stairRoute, flightHeight } from "../../lib/placement/walkLevels";
import { type Home, rise } from "../../lib/placement/home";
import {
  canStand,
  district,
  terrace,
  pathTo,
  distance,
  type Spot,
} from "../../lib/placement/walk";

export type Journey = {
  to: Spot;
  stairs?: number;
  object?: PlacedObject;
  room?: boolean;
};
export type Controls = {
  keys: Set<string>;
  drag: boolean;
  step?: { key:string; pointer:number | null; remaining:number };
};
export function WalkCamera({
  items,
  controls,
  journey,
  arrive,
  active,
  near,
  home,
  floor,
  height,
  screenedStairs,
  fromStairs,
  changeFloor,
  onRoof = false,
  overhead,
}: {
  home: Home;
  floor: number;
  height: number;
  screenedStairs:boolean;
  fromStairs: boolean;
  changeFloor: (next:number) => void;
  onRoof?: boolean;
  overhead: boolean;
  items: PlacedObject[];
  controls: RefObject<Controls>;
  journey: Journey | null;
  arrive: (item?: PlacedObject) => void;
  active: PlacedObject | undefined;
  near: (item?: PlacedObject) => void;
}) {
  const { gl, camera } = useThree();
  const reduced = useReducedMotion();
  const upstairs = floor>0;
  const tall = height>=1 && !fromStairs && !onRoof;
  const landing = stairPoint(floor);
  const inside = useMemo(
    () => onRoof ? ({x,z}: Spot) => Math.abs(x) < 3.55 && Math.abs(z) < 2.6 : (upstairs ? terrace(home) : district(home,screenedStairs)),
    [home, upstairs, onRoof,screenedStairs],
  );
  const motor = useRef({
    pos: onRoof ? {x: 0, z: 2.52} : upstairs || fromStairs
      ? { ...landing }
      : tall ? {x:-2.8,z:11.93} : { x: 7, z: 9.25 },
    flight: false,
    yaw: tall && !upstairs ? -.22 : onRoof || upstairs ? 0 : fromStairs ? Math.PI : gl.domElement.clientWidth < 600 ? 1.02 : 1.31,
    pitch: onRoof ? -.23 : upstairs ? -.1 : tall ? Math.min(.47,.11*height) : 0.008,
    path: [] as Spot[],
    nearest: "",
    steps: 0,
    height: 1.47,
  });
  useEffect(() => {
    const m = motor.current;
    if (m.flight && journey?.stairs !== undefined) return;
    if (m.flight) {
      m.pos = onRoof ? {x:0,z:2.52} : {...stairPoint(floor)};
      m.flight = false;
    }
    m.path = journey
      ? pathTo(m.pos, journey.to, items, journey.object, inside)
      : [];
  }, [items, journey, inside, floor, onRoof]);
  useEffect(() => {
    const canvas = gl.domElement;
    const m = motor.current;
    let start: { x: number; y: number } | null = null;
    function down(e: PointerEvent) {
      start = { x: e.clientX, y: e.clientY };
      controls.current.drag = false;
      canvas.setPointerCapture(e.pointerId);
    }
    function move(e: PointerEvent) {
      if (!start || active || journey) return;
      const dx = e.clientX - start.x,
        dy = e.clientY - start.y;
      if (Math.hypot(dx, dy) < 4 && !controls.current.drag) return;
      controls.current.drag = true;
      m.yaw -= dx * 0.005;
      m.pitch = MathUtils.clamp(m.pitch - dy * 0.005, -1.24, 0.94);
      start = { x: e.clientX, y: e.clientY };
    }
    function up() {
      start = null;
    }
    canvas.addEventListener("pointerdown", down);
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerup", up);
    canvas.addEventListener("pointercancel", up);
    return () => {
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("pointercancel", up);
    };
  }, [gl, controls, active, journey]);
  useFrame((_, delta) => {
    const m = motor.current,
      dt = Math.min(delta, 0.1),
      pos = m.pos;
    if (camera instanceof PerspectiveCamera) {
      // Widen the lens for close furniture on portrait displays only.
      const inspecting = active && ("interior" in active || (active.asset === "marker" && active.visit)) && !overhead;
      const goal = inspecting
        ? MathUtils.clamp(68 + (1 - camera.aspect) * 42, 68, 94)
        : tall && !upstairs && !overhead
          ? 68 + MathUtils.clamp((pos.z-7)/4,0,1)*Math.min(camera.aspect<.8 ? 37 : 23, height*8)
          : onRoof ? (camera.aspect<.8 ? 98 : 82) : 68;
      if (camera.fov !== goal) {
        camera.fov =
          reduced || overhead || Math.abs(goal - camera.fov) < 0.03
            ? goal
            : MathUtils.damp(camera.fov, goal, 8, dt);
        camera.updateProjectionMatrix();
      }
    }
    if (overhead) {
      camera.position.set(
        0,
        Math.max(
          17,
          (16 * gl.domElement.clientHeight) / gl.domElement.clientWidth,
        ),
        5,
      );
      camera.position.y += floor*rise;
      camera.lookAt(0, floor*rise, -1.6);
      return;
    }
    // Consume short taps in simulation time, even between two slow WebGL frames.
    const step = controls.current.step;
    const held = (key: string) => Number(controls.current.keys.has(key) || step?.key===key);
    if(step){
      step.remaining-=dt;
      if(step.pointer===null && step.remaining<=0) controls.current.step=undefined;
    }
    let moved = false;
    if (journey) {
      if (journey.stairs !== undefined && !m.path.length && !m.flight) {
        m.path = stairRoute(floor,journey.stairs);
        m.flight = true;
      }
      // Follow every segment, even when a slow frame spans multiple grid cells.
      // Cap catch-up after returning from a background tab.
      // Follow the same validated path in one frame for reduced motion.
      let remaining = reduced ? Infinity : Math.min(delta, 0.35) * 2.7;
      while (m.path.length && remaining > 0) {
        const next = m.path[0];
        const length = distance(pos, next);
        const step = length <= remaining ? 1 : remaining / length;
        pos.x += (next.x - pos.x) * step;
        pos.z += (next.z - pos.z) * step;
        if (step === 1) m.path.shift();
        remaining -= length;
        moved = true;
      }
      if (!m.path.length && journey.stairs !== undefined) {
        if (m.flight) {
          m.flight = false;
          changeFloor(journey.stairs);
          return;
        }
      } else if (!m.path.length) {
        if (journey.room) {
          m.yaw = 0;
          m.pitch = -0.19;
        }
        arrive(journey.object);
      }
    } else if (!active) {
      const forward = held("w") - held("s"),
        right = held("d") - held("a");
      m.yaw += (held("arrowleft") - held("arrowright")) * dt * 1.85;
      m.pitch = MathUtils.clamp(
        m.pitch + (held("arrowup") - held("arrowdown")) * dt,
        -1.24,
        0.94,
      );
      const speed = (dt * 1.85) / Math.max(1, Math.hypot(forward, right));
      const x =
        pos.x + speed * (right * Math.cos(m.yaw) - forward * Math.sin(m.yaw));
      const z =
        pos.z - speed * (forward * Math.cos(m.yaw) + right * Math.sin(m.yaw));
      if (canStand({ x, z: pos.z }, items, inside)) {
        moved = x !== pos.x;
        pos.x = x;
      }
      if (canStand({ x: pos.x, z }, items, inside)) {
        moved ||= z !== pos.z;
        pos.z = z;
      }
    }
    const target = journey?.object ?? active;
    const eye =
      active?.asset === "charpai"
        ? 1.06
        : active
          ? Math.min(1.55, active.size[1] + 0.46)
          : 1.47;
    m.height = reduced ? eye : MathUtils.damp(m.height, eye, 7, dt);
    if (m.flight) {
      const next=m.path[0];
      const yaw = next ? Math.atan2(pos.x-next.x,pos.z-next.z) : m.yaw;
      m.yaw +=
        Math.atan2(Math.sin(yaw - m.yaw), Math.cos(yaw - m.yaw)) *
        (1 - Math.exp(-dt * 9));
      m.pitch = MathUtils.damp(m.pitch, (journey?.stairs ?? floor)<floor ? -0.69 : 0.32, 7, dt);
    } else if (journey && !target && distance(pos, journey.to) > 0.45) {
      const a = Math.atan2(pos.x - journey.to.x, pos.z - journey.to.z);
      m.yaw +=
        Math.atan2(Math.sin(a - m.yaw), Math.cos(a - m.yaw)) *
        (1 - Math.exp(-dt * 7));
      m.pitch = MathUtils.damp(m.pitch, -0.19, 6, dt);
    }
    if (target) {
      const yaw = Math.atan2(pos.x - target.x, pos.z - target.z);
      const turn = Math.atan2(Math.sin(yaw - m.yaw), Math.cos(yaw - m.yaw));
      m.yaw += reduced ? turn : turn * (1 - Math.exp(-dt * 7));
      const pitch =
        Math.atan2(
          (target.asset === "marker" && target.visit ? target.visit.height : "name" in target
            ? 1.28
            : Math.min(
                2.3,
                target.size[1] *
                  (target.asset === "stove" || target.asset === "sink"
                    ? 0.78
                    : "interior" in target
                      ? 0.57
                      : 0.44),
              )) - m.height,
          distance(pos, target),
        ) - ("interior" in target ? 0.165 : 0.12);
      m.pitch = reduced ? pitch : MathUtils.damp(m.pitch, pitch, 7, dt);
    }
    if (moved) m.steps += dt * 10;
    let elevation = floor * rise;
    if (m.flight && journey?.stairs !== undefined) {
      const base=Math.min(floor,journey.stairs);
      elevation = rise*(base + (base===0 ? MathUtils.clamp((8-pos.x)/4.25,0,1) : flightHeight(pos.x,m.path.length,journey.stairs>floor)));
    }
    camera.position.set(
      pos.x,
      elevation +
        m.height +
        (moved && !reduced ? 0.018 * Math.sin(m.steps) : 0),
      pos.z,
    );
    camera.rotation.set(m.pitch, m.yaw, 0, "YXZ");
    if (!active && !journey) {
      const closest = items
        .filter((o) => {
          const d = distance(pos, o);
          return (
            d < 2.35 &&
            (pos.x - o.x) * Math.sin(m.yaw) + (pos.z - o.z) * Math.cos(m.yaw) >
              0.45 * d
          );
        })
        .sort((a, b) => distance(pos, a) - distance(pos, b))[0];
      if (m.nearest !== (closest?.id ?? "")) {
        m.nearest = closest?.id ?? "";
        near(closest);
      }
    }
  });
  return null;
}
