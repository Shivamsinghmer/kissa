import { entranceHall, type Passage } from "../../lib/placement/passage";

// Coordinates match the front gate (+Z) and the two side doors at Z = 0.
// Flush stonework leaves a continuous, walkable path through both zones.
export function PassageFloor({
  passage,
  width = 8,
  depth = 6,
}: {
  passage: Passage;
  width?: number;
  depth?: number;
}) {
  const hall = passage === entranceHall;
  const w = width - 0.22;
  const d = depth - 0.22;
  const tile = (
    x: number,
    z: number,
    wide: number,
    long: number,
    colour: string,
    y: number,
    rotation = 0,
  ) => (
    <mesh
      receiveShadow
      position={[x, y, z]}
      rotation-y={rotation}
      raycast={() => {}}
    >
      <boxGeometry args={[wide, 0.004, long]} />
      <meshStandardMaterial color={colour} roughness={0.68} />
    </mesh>
  );
  return (
    <group>
      {tile(0, 0, w, d, "#e4c89a", 0.024)}
      {hall && tile(0, d / 4, w, d / 2, "#c97a4b", 0.03)}
      {[0, 1].map((i) => {
        const z = i ? d / 4 : -d / 4;
        const colour = i && hall ? "#fee1a6" : "#a66c3b";
        return (
          <group key={i}>
            {[-1, 1].map((f) => (
              <group key={f}>
                {tile(
                  f * (w / 2 - 0.19),
                  z,
                  0.055,
                  d / 2 - 0.33,
                  colour,
                  0.036,
                )}
                {tile(
                  0,
                  z + f * (d / 4 - 0.19),
                  w - 0.33,
                  0.055,
                  colour,
                  0.036,
                )}
                {tile(
                  f * (w / 2 - 0.29),
                  z,
                  0.024,
                  d / 2 - 0.58,
                  colour,
                  0.036,
                )}
                {tile(
                  0,
                  z + f * (d / 4 - 0.29),
                  w - 0.58,
                  0.024,
                  colour,
                  0.036,
                )}
                {tile(f * w * 0.31, z, 0.36, 0.36, colour, 0.038, Math.PI / 4)}
                {tile(
                  f * w * 0.31,
                  z,
                  0.21,
                  0.21,
                  "#674534",
                  0.044,
                  Math.PI / 4,
                )}
              </group>
            ))}
          </group>
        );
      })}
      {hall && (
        <>
          {tile(0, d / 4, 0.76, 0.76, "#fff0c6", 0.036)}
          {tile(0, d / 4, 0.76, 0.76, "#fff0c6", 0.036, Math.PI / 4)}
          {tile(0, d / 4, 0.52, 0.52, "#226256", 0.042, Math.PI / 4)}
          {tile(0, d / 4, 0.23, 0.23, "#efbc57", 0.048)}
        </>
      )}
    </group>
  );
}
