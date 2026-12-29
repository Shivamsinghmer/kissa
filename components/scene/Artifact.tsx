import { Component, Suspense, useMemo, type ReactNode } from "react";
import { useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { MathUtils, Mesh } from "three";
import type { PlacedObject } from "../../lib/contracts/scene";

import type { Furniture } from "../../lib/placement/interiors";
import { mechanism } from "./RoomAction";
import { useReducedMotion } from "./useReducedMotion";

type ArtifactItem = PlacedObject | Furniture;

// A failed asset should only affect its own object.
export class Boundary extends Component<{ fallback: ReactNode; children: ReactNode }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

export function useModel(name: string) {
  const { scene } = useGLTF("/models/" + name + ".glb", false, false);
  return useMemo(() => {
    // Separate transforms for both beds, shared materials and buffers.
    const copy = scene.clone();
    copy.traverse((node) => {
      if (node instanceof Mesh) {
        node.castShadow = true;
        node.receiveShadow = true;
      }
    });
    return copy;
  }, [scene]);
}

function Finished({ item, active, guided }: { item: ArtifactItem; active: boolean; guided: boolean }) {
  const side = item.asset === "left" || item.asset === "right";
  const name = side || item.asset === "back" ? "wall" : item.asset;
  const model = useModel(guided && name === "pump" ? "rooms/handpump" : name);
  const animate = useMemo(() => mechanism(model), [model]);
  const reduced = useReducedMotion();
  const hinge = useMemo(
    () => model.getObjectByName("Lid") ?? model.getObjectByName("Lever"),
    [model],
  );
  useFrame(({ clock }, dt) => {
    animate(active, dt, reduced);
    if (!hinge) return;
    if (reduced) {
      if (hinge.name === "Lid") hinge.rotation.x = active ? -1.38 : 0;
      else hinge.rotation.z = active ? 0.38 : 0;
      return;
    }
    if (hinge.name === "Lid")
      hinge.rotation.x = MathUtils.damp(
        hinge.rotation.x,
        active ? -1.38 : 0,
        7,
        dt,
      );
    else
      hinge.rotation.z = MathUtils.damp(
        hinge.rotation.z,
        active ? 0.38 + 0.38 * Math.sin(clock.elapsedTime * 4) : 0,
        12,
        dt,
      );
  });
  return (
    <primitive
      object={model}
      dispose={null}
      rotation-y={side ? Math.PI / 2 : 0}
      scale-x={
        side
          ? item.size[2] / 8
          : name === "wall" || name === "floor"
            ? item.size[0] / 8
            : 1
      }
      scale-z={name === "floor" ? item.size[2] / 6 : 1}
    />
  );
}

export function Artifact({
  item,
  children,
  active = false,
  guided = false,
}: {
  active?: boolean;
  guided?: boolean;
  item: ArtifactItem;
  children: ReactNode;
}) {
  return (
    <Boundary fallback={children}>
      <Suspense fallback={children}>
        <Finished item={item} active={active} guided={guided} />
      </Suspense>
    </Boundary>
  );
}
