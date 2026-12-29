import type { Level } from "../../lib/placement/arrangement";
import { MathUtils, type PointLight } from "three";
import { useFrame } from "@react-three/fiber";
import { useReducedMotion } from "./useReducedMotion";
import { Suspense, useMemo, useRef } from "react";
import { featureName, type Feature } from "../../lib/placement/homeFeatures";
import { centers, furnished } from "../../lib/placement/home";
import { place } from "../../lib/placement/demo";
import { Artifact, Boundary, useModel } from "./Artifact";
import { MemoryMarker } from "./MemoryMarker";

type Props = {
  side?: Feature["side"];
  layout?: Level;
  kind: Feature["kind"];
  active?: boolean;
};
function Finished({ kind, active }: Props) {
  const model = useModel("rooms/" + kind);
  const reduced = useReducedMotion();
  const glow = useRef<PointLight>(null);
  const flames = useMemo(
    () =>
      kind === "puja"
        ? [
            model.getObjectByName("LeftDiya"),
            model.getObjectByName("RightDiya"),
          ]
        : null,
    [kind, model],
  );
  const rig = useMemo(() => {
    if (kind !== "well") return null;
    const pail = model.getObjectByName("Pail"),
      rope = model.getObjectByName("Rope");
    return pail && rope ? { pail, rope, base: pail.position.y } : null;
  }, [model, kind]);
  useFrame(({ clock }, dt) => {
    if (flames && glow.current && (active || glow.current.visible)) {
      const time = clock.elapsedTime;
      const light = glow.current;
      light.intensity = reduced
        ? active
          ? 1.8
          : 0
        : MathUtils.damp(light.intensity, active ? 1.8 : 0, 6, dt);
      light.visible = light.intensity > 0.005;
      flames.forEach((flame, i) => {
        if (!flame) return;
        const wave =
          Math.sin(8 * time + 2 * i) + 0.45 * Math.sin(17 * time + i);
        flame.scale.y =
          reduced || !light.visible ? 1 : 1 + wave * light.intensity * 0.075;
      });
    }
    if (!rig) return;
    const goal = rig.base + (active ? 0.78 : 0);
    rig.pail.position.y = reduced
      ? goal
      : MathUtils.damp(rig.pail.position.y, goal, 3.6, dt);
    rig.rope.scale.y = 1 - (rig.pail.position.y - rig.base) / 1.2;
  });
  return (
    <>
      <primitive object={model} dispose={null} />
      {flames && (
        <pointLight
          ref={glow}
          color="#ffb352"
          intensity={0}
          distance={2.55}
          position={[0, 1.16, 0.48]}
        />
      )}
    </>
  );
}

export function HomeFeature({ kind, active, side, layout }: Props) {
  if (side && (kind === "living" || kind === "kitchen" || kind === "bedroom")) {
    const [x, z] = centers[side];
    const pieces = furnished(
      {
        setting: "village",
        finish: "ochre",
        left: "none",
        right: "none",
        back: "none",
        [side]: kind,
      },
      place(["floor"]),
      layout,
    );
    return (
      <group position={[-x, 0, -z + (side === "back" ? 1 : 2)]}>
        {pieces.map((o) =>
          o.asset === "floor" || o.asset === "marker" ? null : (
            <group key={o.id} position={[o.x, 0, o.z]} rotation-y={o.rotation}>
              <Artifact item={o}>
                <mesh position-y={o.size[1] / 2}>
                  <boxGeometry args={o.size} />
                  <meshStandardMaterial color="#ac6c37" />
                </mesh>
              </Artifact>
            </group>
          ),
        )}
      </group>
    );
  }
  const fallback = (
    <MemoryMarker label={featureName({ kind, upper: false }, false)} />
  );
  return (
    <Boundary key={kind} fallback={fallback}>
      <Suspense fallback={fallback}>
        {kind === "clothesline" && <Finished kind="terrace" />}
        <Finished kind={kind} active={active} />
      </Suspense>
    </Boundary>
  );
}
