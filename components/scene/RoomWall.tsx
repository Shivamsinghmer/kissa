import { Html } from "@react-three/drei";
import { isKitchen, type Opening } from "../../lib/placement/room";
import type { PlacedObject } from "../../lib/contracts/scene";

export function RoomWall({
  wall,
  opening,
  hi,
}: {
  wall: PlacedObject;
  opening: Opening;
  hi: boolean;
}) {
  const span = wall.size[wall.asset === "back" ? 0 : 2],
    height = wall.size[1];
  const [width, h] = opening.size,
    center = opening.offset - span / 2;
  const sill = opening.asset === "window" ? 0.85 : 0;
  function board(
    x: number,
    y: number,
    w: number,
    h: number,
    color = "#edc894",
    depth = 0.16,
  ) {
    return (
      <mesh position={[x, y, 0]} castShadow receiveShadow>
        <boxGeometry args={[w, h, depth]} />
        <meshStandardMaterial color={color} />
      </mesh>
    );
  }
  const a = opening.offset - width / 2,
    b = span - opening.offset - width / 2,
    lintel = height - h - sill;
  const trim = isKitchen(opening) ? "#21655d" : "#82452d";
  return (
    <group rotation-y={opening.rotation}>
      {board((a - span) / 2, height / 2, a, height)}
      {board((span - b) / 2, height / 2, b, height)}
      {board(center, height - lintel / 2, width, lintel)}
      {sill > 0 && board(center, sill / 2, width, sill)}
      {board(0, height, span, 0.085, "#ad4c2a", 0.21)}
      {board((a - span) / 2, 0.15, a, 0.3, "#a04829", 0.18)}
      {board((span - b) / 2, 0.15, b, 0.3, "#a04829", 0.18)}
      {sill > 0 && board(center, 0.15, width, 0.3, "#a04829", 0.18)}
      {board(center, h + sill, width + 0.16, 0.11, trim, 0.24)}
      {board(center - width / 2, sill + h / 2, 0.09, h, trim, 0.24)}
      {board(center + width / 2, sill + h / 2, 0.09, h, trim, 0.24)}
      {sill > 0 && (
        <>
          {board(center, sill, width + 0.18, 0.1, trim, 0.32)}
          {board(center, sill + h / 2, 0.045, h, trim, 0.08)}
          {board(center, sill + h / 2, width, 0.045, trim, 0.08)}
        </>
      )}
      {isKitchen(opening) && (
        <Html
          center
          position={[center, height + 0.27, 0]}
          style={{ pointerEvents: "none" }}
        >
          <span
            style={{
              background: "#21534c",
              color: "#fffaf0",
              padding: "5px 12px",
              fontSize: 13,
              borderRadius: 18,
            }}
          >
            {hi ? "रसोई" : "Kitchen"}
          </span>
        </Html>
      )}
    </group>
  );
}
