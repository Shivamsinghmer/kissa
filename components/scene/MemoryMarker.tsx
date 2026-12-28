import { Billboard, Html } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import { Suspense, useEffect, useState } from "react";
import { householdModel, type Household } from "../../lib/placement/household";
import {catalogue} from "../../lib/catalogue";
import {assets, type Scene} from "../../lib/scene";
import { Boundary, useModel } from "./Artifact";

function Keepsake({ id, onMount }: {
  id: Household[0];
  onMount: (model: Household[0] | undefined) => void;
}) {
  const model = useModel("household/" + id);
  useEffect(() => {
    onMount(id);
    return () => onMount(undefined);
  }, [id, onMount]);
  return (
    <group>
      {/* A low wooden chowki raises the small pieces and gives touch a broad target. */}
      <mesh castShadow receiveShadow position-y={0.086}>
        <cylinderGeometry args={[0.3, 0.29, 0.045, 40]} />
        <meshStandardMaterial color="#854328" />
      </mesh>
      <mesh position-y={0.09}>
        <cylinderGeometry args={[0.3, 0.3, 0.008, 40]} />
        <meshStandardMaterial color="#e7a442" metalness={0.42} />
      </mesh>
      {[-1, 1].map(x => [-1, 1].map(z => (
        <mesh key={x + "," + z} position={[x * 0.16, 0.032, z * 0.16]} castShadow>
          <cylinderGeometry args={[0.035, 0.025, 0.064, 12]} />
          <meshStandardMaterial color="#582a1a" />
        </mesh>
      )))}
      <primitive object={model} position-y={0.109} dispose={null} />
    </group>
  );
}

/** A terracotta foot, brass stem and enamel ring. Keep the name in the DOM
 * so the browser can shape the same scripts as the editor. */
function Pin() {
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
    </group>
  );
}

function ExtraPiece({asset}:{asset:Scene[number]}){
  const model=useModel(asset==="pump"?"rooms/handpump":asset);
  const [w,h,d]=catalogue[asset].size;
  const scale=Math.min(.57/Math.max(w,d),.96/h,1);
  return <primitive object={model} dispose={null} scale={scale}/>;
}

export function MemoryMarker({ label, caption = label }: { label: string; caption?: string | null }) {
  // Labels live in this canvas's wrapper, separate from model lookup.
  const wrapper = useThree((state) => state.gl.domElement.parentElement);
  const id = householdModel(label);
  const extra=assets.find(a=>catalogue[a].placement==="ground" && (catalogue[a].en===label || catalogue[a].hi===label));
  const [mounted, setMounted] = useState<Household[0]>();
  // A known keepsake gets a close-up camera even if its file fails to load.
  const fallback = <group scale={0.42}><Pin /></group>;
  return (
    <group>
      {id ? (
        <Boundary key={id} fallback={fallback}>
          <Suspense fallback={fallback}>
            <Keepsake id={id} onMount={setMounted} />
          </Suspense>
        </Boundary>
      ) : extra ? <Boundary key={extra} fallback={fallback}><Suspense fallback={fallback}><ExtraPiece asset={extra}/></Suspense></Boundary> : <Pin />}
      {caption && <Html wrapperClass="kissa-marker-wrapper" portal={wrapper ? { current: wrapper } : undefined} center position={[0, 1.28, 0]} zIndexRange={[1, 0]} pointerEvents="none">
        <span className="marker-tag" data-model={mounted === id ? id : undefined} dir="auto">{caption}</span>
      </Html>}
    </group>
  );
}
