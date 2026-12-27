import { vendors } from "../../lib/placement/walk";
import { useReducedMotion } from "./useReducedMotion";
import { useRef } from "react";
import { type Group } from "three";
import { useFrame } from "@react-three/fiber";

type XYZ = [number, number, number];
function Oval({
  c,
  p,
  s,
  tilt = 0,
}: {
  c: string;
  p: XYZ;
  s: XYZ;
  tilt?: number;
}) {
  return (
    <mesh position={p} rotation-z={tilt} scale={s} castShadow>
      <sphereGeometry args={[1, 16, 12]} />
      <meshStandardMaterial color={c} roughness={0.8} />
    </mesh>
  );
}
function Dress({
  c,
  y,
  r,
  b,
  h,
}: {
  c: string;
  y: number;
  r: number;
  b: number;
  h: number;
}) {
  return (
    <mesh position-y={y} castShadow scale-z={0.77}>
      <cylinderGeometry args={[r, b, h, 20]} />
      <meshStandardMaterial color={c} />
    </mesh>
  );
}
export function Neighbor({
  flowers,
  talking,
}: {
  flowers: boolean;
  talking: boolean;
}) {
  const reduced = useReducedMotion();
  const head = useRef<Group>(null),
    arm = useRef<Group>(null);
  const skin = flowers ? "#b66940" : "#9f5635",
    hair = "#221714",
    cloth = flowers ? "#b6314a" : "#216e6a",
    gold = "#eda944";
  useFrame(({ clock, camera }) => {
    const t = reduced ? 0 : clock.elapsedTime;
    if (!head.current || !arm.current) return;
    const { x, z } = vendors[flowers ? 1 : 0];
    head.current.rotation.y = Math.max(
      -0.6,
      Math.min(0.6, Math.atan2(x - camera.position.x, z - camera.position.z)),
    );
    head.current.rotation.x =
      0.04 * Math.sin(t * 2) + (talking ? 0.07 * Math.sin(t * 5) : 0);
    arm.current.rotation.x = talking ? -0.76 + 0.11 * Math.sin(t * 3) : -0.38;
  });
  return (
    <group scale={flowers ? 0.96 : 1}>
      {[-1, 1].map((i) => (
        <group key={i}>
          <Oval
            c="#402721"
            p={[i * 0.113, 0.061, 0.05]}
            s={[0.091, 0.061, 0.156]}
          />
          <Oval
            c="#e3caa4"
            p={[i * 0.11, 0.438, 0]}
            s={[0.099, 0.409, 0.112]}
          />
          <Oval
            c={cloth}
            p={[i * 0.223, 1.112, 0.008]}
            s={[0.082, 0.2, 0.102]}
            tilt={i * 0.26}
          />
        </group>
      ))}
      <Dress
        c={cloth}
        y={flowers ? 0.52 : 0.778}
        r={0.175}
        b={0.26}
        h={flowers ? 0.88 : 0.41}
      />
      <Dress c={gold} y={flowers ? 0.12 : 0.602} r={0.25} b={0.254} h={0.04} />
      <Dress c={cloth} y={1.091} r={0.225} b={0.174} h={0.36} />
      <Oval c={cloth} p={[0, 1.25, 0]} s={[0.26, 0.083, 0.147]} />
      <Dress c={skin} y={1.35} r={0.086} b={0.086} h={0.19} />
      <Oval
        c={flowers ? gold : "#fff0cb"}
        p={[0.009, 1.12, 0.145]}
        s={[0.074, 0.294, 0.04]}
        tilt={-0.67}
      />
      <Oval
        c={skin}
        p={[-0.247, 0.838, 0.097]}
        s={[0.063, 0.178, 0.065]}
        tilt={0.14}
      />
      <group ref={arm} position={[0.259, 0.998, 0]}>
        <Oval c={skin} p={[0, -0.131, 0.048]} s={[0.068, 0.194, 0.07]} />
        <Oval c={skin} p={[0, -0.289, 0.094]} s={[0.068, 0.088, 0.071]} />
        {flowers ? (
          <>
            {[0, 1, 2, 3, 4].map((i) => (
              <Oval
                key={i}
                c={i % 2 ? gold : "#ec5932"}
                p={[
                  0.08 * Math.cos(i * 2),
                  -0.204 + 0.06 * Math.sin(i * 2),
                  0.176 + 0.04 * Math.cos(i),
                ]}
                s={[0.064, 0.061, 0.06]}
              />
            ))}
          </>
        ) : (
          <mesh position={[0, -0.24, 0.178]}>
            <cylinderGeometry args={[0.076, 0.05, 0.137, 18]} />
            <meshStandardMaterial color="#ad5029" />
          </mesh>
        )}
      </group>
      <group ref={head} position={[0, 1.541, 0]}>
        <Oval c={hair} p={[0, 0.045, -0.042]} s={[0.204, 0.23, 0.178]} />
        {flowers && (
          <Oval c={hair} p={[0, 0.131, -0.177]} s={[0.122, 0.121, 0.131]} />
        )}
        <Oval c={skin} p={[0, -0.006, 0.023]} s={[0.187, 0.216, 0.178]} />
        <Oval
          c={hair}
          p={[-0.056, 0.153, 0.099]}
          s={[0.153, 0.065, 0.095]}
          tilt={0.38}
        />
        <Oval
          c={hair}
          p={[0.102, 0.14, 0.093]}
          s={[0.112, 0.057, 0.093]}
          tilt={-0.52}
        />
        {[-1, 1].map((i) => (
          <group key={i}>
            <Oval
              c={skin}
              p={[i * 0.181, -0.015, 0.014]}
              s={[0.032, 0.057, 0.028]}
            />
            <Oval
              c={hair}
              p={[i * 0.074, 0.002, 0.183]}
              s={[0.019, 0.03, 0.014]}
            />
            <Oval
              c="#fff8dd"
              p={[i * 0.074 - 0.004, 0.013, 0.197]}
              s={[0.005, 0.006, 0.005]}
            />
            <Oval
              c={hair}
              p={[i * 0.076, 0.058, 0.17]}
              s={[0.04, 0.009, 0.011]}
              tilt={-i * 0.12}
            />
            {flowers ? (
              <Oval
                c={gold}
                p={[i * 0.181, -0.083, 0.032]}
                s={[0.018, 0.032, 0.015]}
              />
            ) : (
              <Oval
                c={hair}
                p={[i * 0.036, -0.082, 0.185]}
                s={[0.043, 0.017, 0.013]}
                tilt={-i * 0.28}
              />
            )}
          </group>
        ))}
        {flowers && (
          <Oval c="#9a162f" p={[0, 0.075, 0.19]} s={[0.011, 0.012, 0.006]} />
        )}
        <Oval c={skin} p={[0, -0.043, 0.194]} s={[0.03, 0.034, 0.029]} />
        <Oval c="#692e24" p={[0, -0.111, 0.174]} s={[0.04, 0.009, 0.011]} />
      </group>
    </group>
  );
}
