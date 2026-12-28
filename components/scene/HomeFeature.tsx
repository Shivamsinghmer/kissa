import type {Level} from "../../lib/placement/arrangement";
import { MathUtils } from "three";
import { useFrame } from "@react-three/fiber";
import { useReducedMotion } from "./useReducedMotion";
import { Suspense, useMemo } from "react";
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
  const rig = useMemo(() => {
    if (kind !== "well") return null;
    const pail = model.getObjectByName("Pail"),
      rope = model.getObjectByName("Rope");
    return pail && rope ? { pail, rope, base: pail.position.y } : null;
  }, [model, kind]);
  useFrame((_, dt) => {
    if (!rig) return;
    const goal = rig.base + (active ? 0.78 : 0);
    rig.pail.position.y = reduced
      ? goal
      : MathUtils.damp(rig.pail.position.y, goal, 3.6, dt);
    rig.rope.scale.y = 1 - (rig.pail.position.y - rig.base) / 1.2;
  });
  return <primitive object={model} dispose={null} />;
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
      place(["floor"]), layout,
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
