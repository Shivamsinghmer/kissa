import { Component, Suspense, useMemo, type ReactNode } from "react";
import { useGLTF } from "@react-three/drei";
import { Mesh } from "three";
import type { PlacedObject } from "../../lib/contracts/scene";

// A failed asset should only affect its own object.
class Boundary extends Component<{ fallback: ReactNode; children: ReactNode }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

function Finished({ item }: { item: PlacedObject }) {
  const side = item.asset === "left" || item.asset === "right";
  const name = side || item.asset === "back" ? "wall" : item.asset;
  const { scene } = useGLTF("/models/" + name + ".glb", false, false);
  const model = useMemo(() => {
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
  return (
    <primitive
      object={model}
      dispose={null}
      rotation-y={side ? Math.PI / 2 : 0}
      scale-x={side ? 0.75 : 1}
    />
  );
}

export function Artifact({
  item,
  children,
}: {
  item: PlacedObject;
  children: ReactNode;
}) {
  return (
    <Boundary fallback={children}>
      <Suspense fallback={children}>
        <Finished item={item} />
      </Suspense>
    </Boundary>
  );
}
