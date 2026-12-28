import { MathUtils } from "three";
import { useFrame } from "@react-three/fiber";
import { useReducedMotion } from "./useReducedMotion";
import { Suspense, useMemo } from "react";
import { featureName, type Feature } from "../../lib/placement/homeFeatures";
import { Boundary, useModel } from "./Artifact";
import { MemoryMarker } from "./MemoryMarker";

type Props = { kind: Feature["kind"]; active?: boolean };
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

export function HomeFeature({ kind, active }: Props) {
  const fallback = (
    <MemoryMarker label={featureName({ kind, upper: false }, false)} />
  );
  return (
    <Boundary key={kind} fallback={fallback}>
      <Suspense fallback={fallback}>
        <Finished kind={kind} active={active} />
      </Suspense>
    </Boundary>
  );
}
