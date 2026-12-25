"use client";
import { Canvas, useThree } from "@react-three/fiber";
import { Grid, OrbitControls } from "@react-three/drei";
import { catalogue } from "../lib/catalogue";
import type { Scene } from "../lib/scene";
type XYZ = [number, number, number];
function Box({ p, s, c }: { p: XYZ; s: XYZ; c: string }) {
  return (
    <mesh position={p} receiveShadow castShadow>
      <boxGeometry args={s} />
      <meshStandardMaterial color={c} />
    </mesh>
  );
}
function Bed({ z }: { z: number }) {
  return (
    <group position={[-1.5, 0, z]}>
      <Box p={[0, 0.46, 0]} s={[2, 0.12, 0.94]} c="#aa623b" />
      {Array.from({ length: 18 }, (_, i) => (
        <Box
          key={i}
          p={[(i - 8.5) * 0.1, 0.53, 0]}
          s={[0.085, 0.025, 0.86]}
          c={i % 4 ? "#efd79a" : "#578879"}
        />
      ))}
      {[-0.94, 0.94].flatMap((x) =>
        [-0.4, 0.4].map((d) => (
          <Box
            key={x + ":" + d}
            p={[x, 0.28, d]}
            s={[0.12, 0.56, 0.12]}
            c="#74432f"
          />
        )),
      )}
    </group>
  );
}
import { useLayoutEffect } from "react";
function Controls({ reset }: { reset: number }) {
  const { camera, size } = useThree();
  useLayoutEffect(() => {
    camera.position
      .set(9, 9, 13)
      .multiplyScalar(Math.max(1, (0.94 * size.height) / size.width));
    camera.lookAt(0, 0, 0);
  }, [camera, reset, size.width, size.height]);
  return (
    <OrbitControls
      makeDefault
      enablePan={false}
      minDistance={6}
      maxDistance={52}
      maxPolarAngle={1.48}
    />
  );
}
export default function World({
  items,
  reset,
}: {
  items: Scene;
  reset: number;
}) {
  return (
    <Canvas shadows camera={{ position: [9, 9, 13], fov: 36 }} dpr={[1, 1.6]}>
      <hemisphereLight intensity={1.65} groundColor="#f3c9a1" />
      <directionalLight
        castShadow
        position={[3, 9, 5]}
        intensity={2.3}
        shadow-mapSize={[1024, 1024]}
      />
      <Grid
        args={[24, 24]}
        position={[0, -0.16, 0]}
        cellSize={0.5}
        sectionSize={2}
        cellColor="#d7c6ad"
        sectionColor="#ccb99c"
        fadeDistance={34}
      />
      {items.includes("floor") && (
        <Box p={[0, -0.075, 0]} s={catalogue.floor.size} c="#dfaa7a" />
      )}
      {items.includes("back") && (
        <Box p={[0, 1, -3]} s={catalogue.back.size} c="#edbd90" />
      )}
      {[-1, 1].map(
        (x) =>
          items.includes(x < 0 ? "left" : "right") && (
            <Box
              key={x}
              p={[4 * x, 1, 0]}
              s={catalogue[x < 0 ? "left" : "right"].size}
              c="#e5ac7b"
            />
          ),
      )}
      {items.includes("neem") && (
        <group position={[-2.5, 0, -1.7]}>
          <mesh castShadow position={[0, 1.5, 0]}>
            <cylinderGeometry args={[0.12, 0.23, 3, 8]} />
            <meshStandardMaterial color="#774734" />
          </mesh>
          {[
            [0, 3.8, 0],
            [-0.85, 3, 0],
            [0.8, 3, 0.3],
            [0, 3, 1],
            [0, 3, -0.8],
          ].map(([x, y, z], i) => (
            <mesh key={i} position={[x, y, z]} castShadow>
              <dodecahedronGeometry args={[1.15, 1]} />
              <meshStandardMaterial
                flatShading
                color={
                  ["#93aa55", "#568052", "#739449", "#64844a", "#426843"][i]
                }
              />
            </mesh>
          ))}
        </group>
      )}
      {items
        .filter((a) => a === "charpai")
        .map((_, i) => (
          <Bed key={i} z={i * 1.75} />
        ))}
      {items.includes("radio") && (
        <group position={[2, 0.25, 1]}>
          <Box p={[0, 0, 0]} s={[0.8, 0.5, 0.3]} c="#81472a" />
          <Box p={[-0.13, 0, 0.16]} s={[0.44, 0.36, 0.03]} c="#e5c083" />
          <Box p={[0.24, 0.1, 0.16]} s={[0.17, 0.1, 0.03]} c="#30281d" />
        </group>
      )}
      <Controls reset={reset} />
    </Canvas>
  );
}
