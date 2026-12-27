import { Billboard, Html } from "@react-three/drei";
import { useThree } from "@react-three/fiber";

/** A terracotta foot, brass stem and enamel ring. Keep the name in the DOM
 * so the browser can shape the same scripts as the editor. */
export function MemoryMarker({ label }: { label: string }) {
  // A new walk or Voices canvas connects its events after its first render.
  // Always mount the label in that canvas's own wrapper.
  const wrapper = useThree((state) => state.gl.domElement.parentElement);
  return (
    <group>
      <mesh castShadow receiveShadow position-y={0.065}>
        <cylinderGeometry args={[0.23, 0.3, 0.13, 32]} />
        <meshStandardMaterial color="#b84e28" roughness={0.7} />
      </mesh>
      <mesh castShadow position-y={0.15}>
        <cylinderGeometry args={[0.16, 0.22, 0.05, 32]} />
        <meshStandardMaterial color="#ffc865" metalness={0.42} />
      </mesh>
      <mesh castShadow position-y={0.4}>
        <cylinderGeometry args={[0.036, 0.055, 0.48, 16]} />
        <meshStandardMaterial color="#e4a353" metalness={0.38} />
      </mesh>
      <Billboard position-y={0.77}>
        <mesh castShadow>
          <torusGeometry args={[0.18, 0.06, 12, 36]} />
          <meshStandardMaterial color="#176557" roughness={0.25} />
        </mesh>
        <mesh>
          <sphereGeometry args={[0.079, 18, 12]} />
          <meshStandardMaterial color="#ffbb50" metalness={0.3} />
        </mesh>
      </Billboard>
      <Html wrapperClass="kissa-marker-wrapper" portal={wrapper ? { current: wrapper } : undefined} center position={[0, 1.28, 0]} zIndexRange={[1, 0]} pointerEvents="none">
        <span className="marker-tag" dir="auto">{label}</span>
      </Html>
    </group>
  );
}
