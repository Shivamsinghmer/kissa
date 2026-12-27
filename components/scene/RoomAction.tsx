import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { MathUtils, type Mesh, type Object3D } from "three";
import type { InteriorAsset } from "../../lib/placement/interiors";
import { useReducedMotion } from "./useReducedMotion";

// Names are the moving parts exported by interiors.py. Resolve once per
// clone so two rooms with the same furniture animate independently.
export function mechanism(model: Object3D) {
  const find = (name: string) => model.getObjectByName(name);
  const drawer =
    find("SpiceDrawer") ?? find("VanityDrawer") ?? find("Storybook");
  const fridge = find("FridgeDoor"),
    left = find("WardrobeLeft"),
    right = find("WardrobeRight");
  const album = find("AlbumCover"),
    quilt = find("Quilt"),
    pillow = find("Cushion"),
    screen = find("Broadcast");
  if (screen) screen.visible = false;
  let amount = 0;
  return (on: boolean, delta: number, reduced = false) => {
    amount = reduced ? Number(on) : MathUtils.damp(amount, Number(on), 7, delta);
    if (drawer)
      drawer.position.z = amount * (drawer.name === "Storybook" ? 0.18 : 0.32);
    if (fridge) fridge.rotation.y = amount * 1.52;
    if (left) left.rotation.y = -amount * 1.42;
    if (right) right.rotation.y = amount * 1.42;
    if (album) album.rotation.z = amount * 3.025;
    if (quilt) {
      quilt.scale.z = 1 - 0.62 * amount;
      quilt.position.y = 0.047 * amount;
    }
    if (pillow) {
      pillow.position.y = 0.39 * amount;
      pillow.position.x = 0.24 * amount;
      pillow.rotation.z = -0.12 * amount;
    }
    if (screen) screen.visible = on;
  };
}

function Steam({ offset }: { offset: number }) {
  const puff = useRef<Mesh>(null);
  useFrame(({ clock }) => {
    const t = (clock.elapsedTime * 0.77 + offset) % 1;
    if (!puff.current) return;
    puff.current.position.set(
      -0.28 + 0.044 * Math.sin(t * 5),
      1.38 + t * 0.365,
      0.03,
    );
    puff.current.scale.setScalar(0.057 * Math.sin(t * Math.PI));
  });
  return (
    <mesh ref={puff}>
      <sphereGeometry args={[1, 10, 8]} />
      <meshBasicMaterial
        transparent
        opacity={0.34}
        depthWrite={false}
        color="#fffbe9"
      />
    </mesh>
  );
}

export function RoomAction({ asset }: { asset: InteriorAsset }) {
  const reduced = useReducedMotion();
  switch (asset) {
    case "stove":
      return (
        <>
          {!reduced && [0, 0.25, 0.5, 0.75].map((t) => (
            <Steam key={t} offset={t} />
          ))}
          {[-0.28, 0.28].map((x) => (
            <mesh key={x} position={[x, 1.096, 0.03]} rotation-x={Math.PI / 2}>
              <torusGeometry args={[0.112, 0.011, 6, 24]} />
              <meshBasicMaterial color="#4abbff" />
            </mesh>
          ))}
        </>
      );
    case "sink":
      return (
        <mesh position={[-0.3, 1.03, -0.02]}>
          <cylinderGeometry args={[0.011, 0.016, 0.268, 10]} />
          <meshBasicMaterial color="#98e0fa" transparent opacity={0.82} />
        </mesh>
      );
    case "nightstand":
      return (
        <>
          <mesh position={[0.084, 1.062, -0.062]}>
            <cylinderGeometry args={[0.13, 0.208, 0.231, 36, 1, true]} />
            <meshBasicMaterial color="#ffe08d" />
          </mesh>
          <pointLight
            position={[0.084, 1.04, -0.062]}
            intensity={3.2}
            distance={3.1}
            color="#ffb342"
          />
        </>
      );
    case "television":
      return (
        <pointLight
          position={[-0.09, 1, 0.575]}
          intensity={0.36}
          distance={1.9}
          color="#bcefff"
        />
      );
    case "fridge":
      return (
        <pointLight
          position={[0, 1, 0.49]}
          intensity={0.28}
          distance={1.4}
          color="#fff8cd"
        />
      );
    default:
      return null;
  }
}
