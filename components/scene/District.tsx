import { useMemo, useEffect } from "react";
import * as T from "three";
import {
  type Home,
  houseWalls,
  rise,
  centers,
  wings,
  rooms,
} from "../../lib/placement/home";

const colors = { ochre: "#f0bb76", rose: "#dc8669", blue: "#7ebfc4" };
const wood = "#753b25",
  brick = "#a3412c",
  trim = "#fff0c5",
  teal = "#18635f",
  glass = "#244044",
  gold = "#ffb621";
type Kind = "cube" | "leaf" | "pole" | "roof";
type Shape = [T.Matrix4, T.Color];
// Static scenery is batched by geometry, including all trim and railings.
function landscape(base: Home, map: boolean, upstairs: boolean) {
  let home = base,
    elevation = 0;
  const groups: Record<Kind, Shape[]> = {
    cube: [],
    leaf: [],
    pole: [],
    roof: [],
  };
  const city = home.setting === "city",
    paint = colors[home.finish];
  function shape(
    kind: Kind,
    color: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rz = 0,
    ry = 0,
    rx = 0,
  ) {
    const q = new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, "YXZ"));
    groups[kind].push([
      new T.Matrix4().compose(
        new T.Vector3(x, y + elevation, z),
        q,
        new T.Vector3(w, h, d),
      ),
      new T.Color(color),
    ]);
  }
  function box(
    c: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rz = 0,
    ry = 0,
    rx = 0,
  ) {
    shape("cube", c, x, y, z, w, h, d, rz, ry, rx);
  }
  function pole(
    c: string,
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
  ) {
    shape("pole", c, x, y, z, r, h, r);
  }
  const lane = city ? "#66686c" : "#dcad73";
  box(city ? "#bca888" : "#a2ac5c", 0, -0.19, 0, 170, 0.32, 170);
  box(lane, 0, -0.052, 8, 90, 0.1, 7.2);
  for (const z of [3.74, 12.04])
    box(city ? "#c5b69f" : "#dabb8c", 0, -0.034, z, 78, 0.06, 1.56);
  for (const x of [-11, 11]) box(lane, x, -0.051, -6, 5, 0.09, 22);
  box(lane, 0, -0.051, -10, 24, 0.09, 5);
  if (city)
    for (let i = -12; i <= 12; i++)
      box("#f9e8ba", i * 3, 0.002, 8, 1.6, 0.008, 0.12);
  else
    for (let i = -45; i <= 45; i++)
      box(i % 2 ? "#748f3e" : "#8e9c34", i * 1.2, -0.045, -29, 1, 0.12, 15);
  // Kerbs, street trees, and the flower cart on the west side of the lane.
  for (let i = -36; i < 37; i++) {
    box(
      city && i % 2 ? "#4f5254" : city ? "#ecd895" : "#ca9964",
      i,
      0.038,
      11.62,
      0.97,
      0.093,
      0.16,
    );
    if (Math.abs(i) > 1 && Math.abs(i) !== 11)
      box(
        city && i % 2 ? "#655d53" : "#deb782",
        i,
        0.03,
        4.26,
        0.97,
        0.075,
        0.17,
      );
  }
  for (const x of [-6.7, 6.7]) {
    if (home.upper && x > 0) continue;
    for (const side of [-1, 1]) {
      pole(brick, x + side * 0.34, 0.24, 3.49, 0.236, 0.48);
      pole(wood, x + side * 0.34, 0.47, 3.49, 0.248, 0.08);
      for (let j = 0; j < 7; j++)
        shape(
          "leaf",
          j % 2 ? "#55743d" : "#739237",
          x + side * 0.34 + 0.15 * Math.sin(j * 2),
          0.67 + 0.066 * j,
          3.49 + 0.15 * Math.cos(j * 2),
          0.14,
          0.28,
          0.15,
          Math.sin(j * 2) * 0.75,
        );
    }
  }
  for (const x of [-8.2, 17.5]) {
    box(teal, x, 0.67, 5.05, 2.33, 0.29, 1.09);
    for (const i of [-1, 1]) {
      for (const j of [-1, 1]) {
        pole(wood, x + i * 1.04, 1.58, 5.05 + j * 0.43, 0.035, 1.84);
        shape(
          "pole",
          "#373435",
          x + i * 0.78,
          0.34,
          5.05 + j * 0.527,
          0.352,
          0.096,
          0.352,
          0,
          0,
          Math.PI / 2,
        );
        shape(
          "pole",
          "#d89f44",
          x + i * 0.78,
          0.34,
          5.05 + j * 0.588,
          0.237,
          0.02,
          0.237,
          0,
          0,
          Math.PI / 2,
        );
      }
    }
    for (let i = -6; i <= 6; i++) {
      box(
        i % 2 ? brick : "#f9d593",
        x + i * 0.205,
        2.37,
        5.05,
        0.206,
        0.084,
        1.45,
        0,
        0,
        -0.12,
      );
      for (let j = 0; j < 4; j++) {
        shape(
          "leaf",
          i < 0 ? gold : "#d13e21",
          x + i * 0.166,
          0.884 + Math.sin(i * 4) * 0.024,
          4.72 + j * 0.21,
          0.122,
          0.11,
          0.12,
        );
      }
    }
  }
  function tree(x: number, z: number, i: number) {
    const h = 3.56 + Math.cos(i * 45) * 0.38;
    pole("#664329", x, h / 2, z, 0.18, h);
    for (let j = 0; j < 8; j++) {
      const a = j * 2.4;
      shape(
        "leaf",
        ["#516e39", "#71913b", "#95a94c", "#5d8140"][(i + j) % 4],
        x + Math.cos(a),
        h + 0.39 * (j % 4),
        z + Math.sin(a),
        1.25,
        1.18,
        1.25,
      );
    }
  }
  function windowAt(x: number, y: number, z: number, dir: number) {
    box(wood, x, y, z, 1.24, 1.53, 0.139);
    box(glass, x, y, z + dir * 0.074, 1.02, 1.28, 0.055);
    for (const offset of [-0.42, 0, 0.42])
      box(trim, x + offset, y, z + dir * 0.112, 0.047, 1.33, 0.044);
    for (const rise of [-0.36, 0, 0.36])
      box(teal, x, y + rise, z + dir * 0.132, 1.1, 0.035, 0.034);
    box(trim, x, y + 0.83, z + dir * 0.15, 1.57, 0.107, 0.55);
    box(trim, x, y - 0.776, z + dir * 0.04, 1.34, 0.095, 0.31);
  }
  function house(x: number, z: number, dir: number, i: number) {
    const floors = city ? 3 + ((i * 7) % 5) : 1 + (i % 4 === 1 ? 1 : 0);
    const c = [
      "#dfa163",
      "#7eaca6",
      "#d9775b",
      "#efd7a5",
      "#c6928b",
      "#e4b956",
    ][i % 6];
    const h = floors * 3.2;
    box(c, x, h / 2, z - dir * 2.81, 6.9, h, 5.62);
    box(brick, x, 0.25, z, 6.91, 0.5, 0.1);
    for (let j = 0; j < floors; j++) {
      const y = j * 3.2;
      for (const k of [-2.15, 2.15]) windowAt(x + k, y + 1.6, z, dir);
      box(trim, x, y + 3.13, z, 7.14, 0.18, 0.4);
      box(wood, x, y + 1.18, z, 0.99, 2.36, 0.14);
      for (const s of [-0.21, 0.21])
        box(teal, x + s, y + 1.18, z + dir * 0.09, 0.39, 2.18, 0.09);
      if (j > 0) {
        box(trim, x, y + 0.03, z + dir * 0.54, 3.8, 0.18, 1.22);
        box(teal, x, y + 1.05, z + dir * 1.11, 3.8, 0.074, 0.067);
        for (let r = -8; r <= 8; r++)
          box(teal, x + r * 0.22, y + 0.55, z + dir * 1.11, 0.046, 1, 0.043);
      }
    }
    if (!city) {
      for (const side of [-1, 1]) {
        box(
          brick,
          x + side * 1.84,
          h + 0.56,
          z - dir * 2.77,
          3.93,
          0.16,
          6.56,
          -0.324 * side,
        );
        for (let k = 0; k < 14; k++)
          box(
            "#cd6437",
            x + side * 1.84,
            h + 0.65,
            z - dir * 2.77 + (0.25 + k * 0.46 - 3.2),
            3.96,
            0.055,
            0.08,
            -0.324 * side,
          );
      }
    } else {
      pole("#3d4041", x + 1.85, h + 0.88, z - dir, 0.77, 1.76);
      for (let k = 0; k < 4; k++)
        pole("#282c2e", x + 1.85, h + 0.32 + k * 0.4, z - dir, 0.8, 0.08);
    }
    if (dir === -1 && Math.abs(x) < 25) {
      for (let k = -5; k <= 5; k++)
        box(
          k % 2 ? trim : i % 2 ? brick : teal,
          x + k * 0.53,
          2.55,
          z - 0.68,
          0.54,
          0.11,
          1.59,
          0,
          0,
          -0.29,
        );
      box(wood, x, 0.435, z - 0.69, 4.9, 0.87, 0.72);
      for (let k = -7; k <= 7; k++)
        shape(
          "leaf",
          k % 3 ? gold : "#c8421e",
          x + k * 0.29,
          0.96,
          z - 0.71,
          0.184,
          0.15,
          0.19,
        );
    }
  }
  for (let i = 0; i < 11; i++) {
    const x = (i - 5) * 7.65;
    house(x, 13.7, -1, i);
    if (Math.abs(x) > 13) house(x, 2.7, 1, i + 3);
    house(x, -13.46, 1, i + 5);
    if (!city || i % 2 === 0) tree(x + 3.56, 12.77, i);
    if (Math.abs(x) > 13) tree(x - 3.4, 3.21, i + 1);
  }
  for (const x of home.upper
    ? [-9.1, 9.1, -7.1, 7.1]
    : [-8.35, 8.35, -5.8, 6.8])
    tree(x, -5, Math.abs(Math.floor(x)));
  for (const x of [-5.64, 5.64]) {
    if (home[x < 0 ? "left" : "right"] === "none" && !home.upper) {
      tree(x, 0, 1);
      box("#789842", x, -0.03, 0, 3, 0.1, 6);
    }
  }
  for (let i = -4; i <= 4; i++) {
    const x = i * 8 + 3.4;
    if (home.upper && (i === 0 || i === -1)) continue;
    pole("#615b51", x, 2.98, 4.05, 0.075, 5.96);
    box(wood, x, 5.63, 4.05, 0.19, 0.12, 1.25);
    for (const z of [3.64, 4.47])
      for (let j = 0; j < 10; j++) {
        const a = 5.7 - 0.69 * Math.sin((j * Math.PI) / 10),
          b = 5.7 - 0.69 * Math.sin(((j + 1) * Math.PI) / 10);
        box(
          "#292520",
          x + j * 0.8 + 0.4,
          (a + b) / 2,
          z,
          0.86,
          0.023,
          0.023,
          Math.atan2(b - a, 0.8),
        );
      }
  }
  if (home.upper) {
    // Keep the copper line above the flight and clear of the landing.
    if (!map)
      for (const z of [3.64, 4.47])
        box("#292520", 3.4, 5.7, z, 16, 0.023, 0.023);
    // The flight starts on the lane and arrives at the gallery.
    for (let n = 0; n < 17; n++) {
      const x = 7.875 - n * 0.25,
        h = ((n + 1) * rise) / 17;
      box(paint, x, h / 2, 3.8, 0.251, h, 1.18);
      box(brick, x, h, 3.8, 0.27, 0.045, 1.23);
      if (n % 2 === 0) box(teal, x, h + 0.46, 4.39, 0.058, 0.91, 0.058);
    }
    box(
      wood,
      5.88,
      rise * 0.53 + 0.91,
      4.39,
      5.34,
      0.08,
      0.09,
      -Math.atan(rise / 4.25),
    );
    for (const x of [-3.8, 3.8]) box(teal, x, rise / 2, 0.74, 0.14, rise, 0.14);
  }
  for (const high of base.upper ? [false, true] : [false]) {
    if (map && high !== upstairs) continue;
    elevation = high ? rise : 0;
    home = high ? { ...base, ...base.upper } : base;
    const cut = map && high === upstairs;
    if (high) {
      if (!map) {
        // Open ground-floor wings need columns under an occupied floor.
        for (const side of wings) {
          if (base[side] !== "none" || home[side] === "none") continue;
          const [x, z] = centers[side];
          for (const a of [-1, 1])
            for (const b of [-1, 1])
              box(
                teal,
                x + a * (side === "back" ? 3.8 : 1.8),
                -rise / 2,
                z + b * (side === "back" ? 1.8 : 2.8),
                0.18,
                rise,
                0.18,
              );
        }
      }
      const rail = (x: number, z: number, length: number, alongZ = false) => {
        const h = cut ? 0.27 : 0.92;
        box(
          teal,
          x,
          h,
          z,
          alongZ ? 0.08 : length,
          0.095,
          alongZ ? length : 0.08,
        );
        for (let i = 0; i <= Math.ceil(length / 0.36); i++) {
          const u = length * (i / Math.ceil(length / 0.36) - 0.5);
          box(
            wood,
            x + (alongZ ? 0 : u),
            h / 2,
            z + (alongZ ? u : 0),
            0.045,
            h,
            0.045,
          );
        }
      };
      box(trim, 0, -0.095, 0.35, 8, 0.19, 2.3);
      box(trim, -0.39, -0.095, -1.9, 1.9, 0.19, 2.2);
      box(trim, 3, -0.095, 2.97, 1.8, 0.19, 2.94);
      rail(-0.95, 1.47, 6.1);
      rail(2.13, 2.96, 2.96, true);
      rail(3, 4.4, 1.8);
      rail(3.85, 2.33, 1.68, true);
      rail(-2.67, -0.77, 2.66);
      rail(2.28, -0.77, 3.44);
      rail(-1.31, -1.9, 2.2, true);
      rail(0.53, -1.9, 2.2, true);
      if (home.left === "none") rail(-3.97, 0.35, 2.3, true);
      if (home.right === "none") rail(3.97, 0.35, 2.3, true);
      if (home.back === "none") rail(-0.39, -2.96, 1.9);
    }
    // Family compound. Openings, visible wall segments and collision all use one plan.
    for (const [x, z, w, d] of houseWalls(home)) {
      if (high && z === 3 && w === 2.9) continue;
      // A closed upstairs wing terminates in a gallery railing.
      if (high && ((d === 6 && Math.abs(x) === 4) || (z === -3 && w === 8)))
        continue;
      const h = cut ? 0.58 : 3.15;
      // A real opening above the rear room sill looks onto the courtyard.
      if (high && !cut && z === -3 && x === -2.7) {
        box(paint, x, 0.48, z, w, 0.96, d);
        box(paint, x, 2.78, z, w, 0.74, d);
        for (const a of [-3.82, -1.58]) box(paint, a, 1.69, z, 0.36, 1.46, d);
        for (const y of [0.98, 2.41]) box(wood, x, y, z, 2.08, 0.08, 0.24);
        for (const a of [-3.65, -2.7, -1.75])
          box(teal, a, 1.68, z, 0.052, 1.47, 0.2);
        continue;
      }
      box(paint, x, h / 2, z, w, h, d);
      box(brick, x, 0.19, z, w + 0.03, 0.38, d + 0.03);
      box(trim, x, 0.42, z, w + 0.035, 0.043, d + 0.035);
      box(brick, x, h, z, w + 0.1, 0.14, d + 0.1);
    }
    for (const side of [-1, 1]) {
      if (high && !map && home[side < 0 ? "left" : "right"] !== "none")
        windowAt(side * 6, 1.54, 3.09, 1);
      if (!high && !map) {
        windowAt(side * 2.65, 1.54, 3.09, 1);
        windowAt(side * 2.65, 1.54, 2.91, -1);
        if (home[side < 0 ? "left" : "right"] !== "none")
          windowAt(side * 6, 1.54, 3.09, 1);
        for (const dz of [-1.36, 1.36])
          box(
            wood,
            side * 1.35,
            1.38,
            3 + dz * 0.07,
            0.52,
            2.76,
            0.13,
            0,
            side * 1.25,
          );
        for (const x of [1.16, 3.93]) {
          pole(teal, x * side, 1.48, 3.31, 0.14, 2.96);
          for (const y of [0.16, 2.77])
            pole(trim, x * side, y, 3.31, 0.215, 0.32);
        }
      }
    }
    if (!high && !map) {
      box(wood, 0, 2.85, 3, 2.35, 0.64, 0.24);
      box(
        trim,
        home.upper ? -1 : 0,
        3.05,
        3.23,
        home.upper ? 6 : 8.43,
        0.18,
        1.32,
      );
      box(
        brick,
        home.upper ? -1 : 0,
        3.26,
        3.35,
        home.upper ? 6 : 8.6,
        0.17,
        1.51,
        0,
        0,
        0.2,
      );
      for (let i = -12; i <= 12; i++)
        shape(
          "leaf",
          i % 3 ? "#ff9617" : gold,
          i * 0.088,
          2.56 - 0.19 * Math.abs(Math.cos(i * 0.263)),
          3.19,
          0.061,
          0.068,
          0.07,
        );
    }
    for (const side of wings) {
      const type = home[side];
      if (type === "none") continue;
      const [x, z] = centers[side];
      const back = side === "back";
      const w = back ? 8 : 4,
        d = back ? 4 : 6,
        far = z - d / 2;
      box("#d19e69", x, -0.048, z, w, 0.1, d);
      if (!map) {
        box(trim, x, 3.12, z, w + 0.3, 0.17, d + 0.3);
        box(brick, x, 3.24, z, w + 0.44, 0.12, d + 0.44);
        if (back) box(paint, -0.45, 2.77, -3, 2, 0.76, 0.18);
        else box(paint, Math.sign(x) * 4, 2.77, 0, 0.18, 0.76, 2);
        windowAt(x, 1.73, far + 0.09, 1);
        pole(wood, x, 2.77, z, 0.038, 0.54);
        for (let i = 0; i < 3; i++)
          box(
            "#584038",
            x + 0.46 * Math.sin(i * 2.094),
            2.48,
            z + 0.46 * Math.cos(i * 2.094),
            0.165,
            0.047,
            0.91,
            0,
            i * 2.094,
          );
      }
      const rug =
        type === "kitchen"
          ? "#247c70"
          : type === "bedroom"
            ? "#26415b"
            : "#af4931";
      box(rug, x, 0.009, z + 0.37, 2.8, 0.012, 1.85);
      for (const dz of [-0.79, 0.79]) {
        box(trim, x, 0.016, z + 0.37 + dz, 2.74, 0.002, 0.046);
        for (let j = -6; j <= 6; j++)
          box(
            gold,
            x + j * 0.197,
            0.016,
            z + 0.37 + dz * 0.824,
            0.083,
            0.002,
            0.083,
            0,
            Math.PI / 4,
          );
      }
    }
  }
  elevation = 0;
  if (!city) {
    for (let i = 0; i < 20; i++)
      shape(
        "leaf",
        i % 2 ? "#98a951" : "#78984d",
        -32 + Math.sin(i) * 8,
        0,
        -16 + i * 2.35,
        7,
        4 + (i % 4),
        5,
      );
  }
  for (let i = 1; i < 130; i++) {
    const x = Math.sin(i * 32.76) * 24,
      z = (i % 2 ? 4.6 : 11.32) + 0.49 * Math.sin(i * 16.96);
    shape(
      "leaf",
      i % 2 ? "#b28229" : "#977741",
      x,
      0.01,
      z,
      0.052,
      0.008,
      0.019,
      0,
      i * 0.56,
    );
  }
  return groups;
}
const primitives = {
  cube: () => new T.BoxGeometry(),
  pole: () => new T.CylinderGeometry(1, 1, 1, 12),
  leaf: () => new T.IcosahedronGeometry(1, 1),
  roof: () => new T.ConeGeometry(1, 1, 1, 4),
};
function Batch({ kind, shapes }: { kind: Kind; shapes: Shape[] }) {
  const batch = useMemo(() => {
    const pixels = new Uint8Array(128 * 128 * 4);
    let seed = 42;
    for (let i = 0; i < pixels.length; i += 4) {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      const k = 227 + (seed >>> 28) * 1.8;
      pixels.set([k, k, k, 255], i);
    }
    const map = new T.DataTexture(pixels, 128, 128);
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.magFilter = T.LinearFilter;
    map.minFilter = T.LinearMipMapLinearFilter;
    map.generateMipmaps = true;
    map.needsUpdate = true;
    const material = new T.MeshStandardMaterial({ roughness: 0.85, map });
    material.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader.replace(
        "#include <uv_vertex>",
        "#include <uv_vertex>\n vMapUv *= max(vec2(1.), vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[2].xyz))*.45);",
      );
    };
    const mesh = new T.InstancedMesh(
      primitives[kind](),
      material,
      shapes.length,
    );
    shapes.forEach(([transform, color], i) => {
      mesh.setMatrixAt(i, transform);
      mesh.setColorAt(i, color);
    });
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.computeBoundingSphere();
    return mesh;
  }, [shapes, kind]);
  useEffect(
    () => () => {
      batch.geometry.dispose();
      batch.material.map?.dispose();
      batch.material.dispose();
      batch.dispose();
    },
    [batch],
  );
  return <primitive object={batch} raycast={() => {}} />;
}
function Sign({
  label,
  pos,
  yaw = 0,
  w = 1.76,
}: {
  label: string;
  pos: [number, number, number];
  yaw?: number;
  w?: number;
}) {
  const map = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 128;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "#154843";
    ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = "#eebb64";
    ctx.lineWidth = 5;
    ctx.strokeRect(7, 7, 498, 114);
    ctx.fillStyle = "#fff1cf";
    ctx.font = "bold 58px Georgia, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, 256, 67, 470);
    const texture = new T.CanvasTexture(c);
    texture.colorSpace = T.SRGBColorSpace;
    return texture;
  }, [label]);
  useEffect(() => () => map.dispose(), [map]);
  return (
    <mesh position={pos} rotation-y={yaw}>
      <planeGeometry args={[w, w / 4]} />
      <meshBasicMaterial map={map} />
    </mesh>
  );
}
export function District({
  home,
  roomName,
  upstairs,
  map,
  hi,
}: {
  home: Home;
  roomName?:(side: (typeof wings)[number])=>string;
  upstairs: boolean;
  map: boolean;
  hi: boolean;
}) {
  const layout = useMemo(
    () => landscape(home, map, upstairs),
    [home, map, upstairs],
  );
  return (
    <>
      {!map && (
        <mesh>
          <sphereGeometry args={[90, 32, 16]} />
          <shaderMaterial
            side={T.BackSide}
            depthWrite={false}
            vertexShader="varying vec3 ray;void main(){ray=position-cameraPosition;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}"
            fragmentShader={
              "varying vec3 ray; void main(){vec3 v=normalize(ray);vec3 sky=mix(vec3(.98,.82,.63),vec3(.21,.6,.89),smoothstep(-.04,.52,v.y));float sun=pow(max(0.,dot(v,normalize(vec3(-1.,.52,.13)))),36.);gl_FragColor=vec4(sky+sun*vec3(.62,.41,.2),1.);\n#include <colorspace_fragment>\n}"
            }
          />
        </mesh>
      )}
      {(Object.keys(layout) as Kind[]).map((k) =>
        layout[k].length ? <Batch key={k} kind={k} shapes={layout[k]} /> : null,
      )}
      {!map && (
        <>
          <Sign label={hi ? "अपना घर" : "Apna Ghar"} pos={[0, 2.84, 3.14]} />
          <group position-y={upstairs ? rise : 0}>
            {wings.map((side) =>
              (upstairs && home.upper ? home.upper : home)[side] ===
              "none" ? null : (
                <Sign
                  key={side}
                  label={
                    roomName?.(side) ?? rooms[(upstairs && home.upper ? home.upper : home)[side]][
                      hi ? 1 : 0
                    ]
                  }
                  pos={
                    side === "back"
                      ? [-0.45, 2.75, -2.88]
                      : [side === "left" ? -3.89 : 3.89, 2.75, 0]
                  }
                  yaw={
                    side === "back"
                      ? 0
                      : side === "left"
                        ? Math.PI / 2
                        : -Math.PI / 2
                  }
                />
              ),
            )}
          </group>
          {[
            "चाय • Chai",
            "फल • Fruit",
            "फूल • Flowers",
            "मिठाई • Sweets",
            "किराना • Store",
          ].map((text, i) => (
            <Sign
              key={text}
              label={text}
              pos={[(i - 2) * 7.65, 3.13, 13.45]}
              yaw={Math.PI}
              w={3}
            />
          ))}
        </>
      )}
    </>
  );
}
