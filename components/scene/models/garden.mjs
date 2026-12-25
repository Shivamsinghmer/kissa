import { PlaneGeometry } from "three";
import {
  vec,
  mat,
  put,
  emit,
  random,
  rod,
  tau,
  turn,
  ring,
  box,
  bend,
} from "./mesh.mjs";
import {
  brass,
  clay,
  wood,
  dark,
  lime,
  red,
  paint,
  surface,
} from "./finish.mjs";
const { cos, sin, PI } = Math;
// A compound spray. Paint each lanceolate leaflet with its own midrib.
async function spray(broad) {
  let body = "";
  for (const angle of [-46, 0, 46]) {
    body += `<g transform="rotate(${angle} 256 468)"><path d="M256 480 Q225 310 256 90" fill="none" stroke="#745630" stroke-width="5"/>`;
    for (let i = 0; i < 6; i++)
      for (const side of [-1, 1]) {
        const y = 410 - 56 * i,
          w = broad ? 55 : 29;
        body += `<g transform="translate(${242 + (3 - i) ** 2} ${y}) scale(${side} 1) rotate(${-10 + random() * 16})">
       <path d="M0 0 Q35 ${w - 55} 103 -67 Q33 ${-w - 47} 0 0" fill="${["#8fbc4a", "#669638", "#98bd51", "#accd54", "#729d35"][Math.floor(random() * 5)]}"/>
       <path d="M0 0L93 -62Q30 ${-w - 39} 0 0" fill="#28390d" opacity=".19"/>
       <path d="M0 0L92 -60" stroke="#d6e886" stroke-width="1.8"/></g>`;
      }
    body += "</g>";
  }
  return paint(512, 512, body, true);
}
const bark = mat(
  "Fissured bark",
  0x826047,
  0.98,
  0,
  await surface(
    384,
    384,
    (u, v) => {
      const x = u * 74 + sin(20 * v + u * 32) + 0.4 * sin(v * 43 + u * 50);
      const n =
        Math.abs(sin(x * 2.2)) ** 0.4 * 0.45 +
        0.19 * random() +
        0.12 * cos(x * 0.6);
      return [0xffffff, 0.39 + n, n * 1.35];
    },
    2,
  ),
);
const foliage = await spray(false);
const greens = [0x8aa54f, 0xb6bf76, 0xd5dc8a, 0xffe9a3].map((c, i) =>
  mat("Neem " + i, c, 0.92, 0, foliage),
);
function cluster(origin, diameter, materials, count) {
  for (let i = 0; i < count; i++) {
    const angle = i * 2.4,
      dist = random() * 0.46;
    const pos = vec(origin).add(
      vec([
        cos(angle) * dist,
        (random() - 0.55) * 0.68,
        sin(angle) * dist,
      ]).multiplyScalar(diameter),
    );
    const w = diameter * (0.47 + 0.4 * random());
    const geo = new PlaneGeometry(w, w);
    put(
      materials[
        Math.min(
          materials.length - 1,
          Math.floor(
            materials.length * (0.6 * random() + 0.4 * (1 - i / count)),
          ),
        )
      ],
      geo,
      pos.toArray(),
      [random() * PI, angle, random() * PI],
    );
  }
}
function branch(a, b, base, tip, n = 9) {
  const middle = vec(a).lerp(vec(b), 0.48);
  middle.x += base * (random() - 0.5);
  middle.z += base * (random() - 0.5);
  const mid = middle.toArray();
  rod(bark, a, mid, base, base * 0.64 + tip * 0.36, n);
  rod(bark, mid, b, base * 0.68 + tip * 0.36, tip, n);
}
turn(
  bark,
  [0, 0, 0],
  [
    [0, 0.3],
    [0.13, 0.24],
    [0.46, 0.198],
    [1.1, 0.17],
    [1.48, 0.18],
    [1.75, 0.13],
    [2.24, 0.096],
    [2.8, 0.06],
    [3.3, 0.022],
  ],
  14,
);
for (let i = 0; i < 9; i++) {
  const a = i * 2.4;
  const d = 0.33 + 0.17 * sin(a * 3.6);
  branch([0, 0.15, 0], [cos(a) * d, 0.01, sin(a) * d], 0.078, 0.009, 7);
}
for (let i = 0; i < 13; i++) {
  const a = i * 2.4,
    y = 1.28 + i * 0.124;
  const length = 1.22 - i * 0.063 + 0.14 * random();
  const fork = [
    cos(a) * length * 0.7,
    y + 0.74 + random() * 0.27,
    sin(a) * length * 0.7,
  ];
  branch([0, y, 0], fork, 0.098 - i * 0.004, 0.043);
  for (let j = 0; j < 5; j++) {
    const angle = a + (j - 2) * 0.71;
    const tip = [
      fork[0] + cos(angle) * 0.68,
      fork[1] + 0.19 + random() * 0.69,
      fork[2] + sin(angle) * 0.68,
    ];
    branch(fork, tip, 0.04, 0.009, 6);
    cluster(tip, 0.84, greens, 18);
  }
}
emit("neem");

const earth = mat("Soil", 0x4d3021);
for (const [y, w, h, m] of [
  [0.05, 0.76, 0.1, clay],
  [0.13, 0.696, 0.065, lime],
  [0.19, 0.64, 0.055, red],
  [0.395, 0.564, 0.38, lime],
  [0.586, 0.61, 0.055, red],
  [0.639, 0.66, 0.065, lime],
  [0.708, 0.73, 0.074, clay],
  [0.74, 0.666, 0.025, earth],
])
  box(m, [0, y, 0], [w, h, w], 0.011);
for (let i = 0; i < 4; i++) {
  const a = (i * PI) / 2;
  const at = (u, v, r) => [r * sin(a) + u * cos(a), v, r * cos(a) - u * sin(a)];
  box(lime, at(0, 0.773, 0.337), [0.723, 0.082, 0.054], 0.009, [0, a, 0]);
  for (const u of [-0.23, 0.23])
    box(clay, at(u, 0.39, 0.285), [0.027, 0.33, 0.01], 0, [0, a, 0]);
  for (const [w, r, m] of [
    [0.215, 0.286, clay],
    [0.17, 0.29, lime],
    [0.101, 0.294, red],
  ])
    box(m, at(0, 0.393, r), [w, w, 0.008], 0, [0, a, PI / 4]);
}
const basil = await spray(true);
const leaves = [0x99a95b, 0xd1dd8f, 0xfcf3a4].map((c, i) =>
  mat("Tulsi " + i, c, 0.88, 0, basil),
);
for (let i = 0; i < 18; i++) {
  const a = i * 2.4,
    d = random() * 0.27;
  const p = [d * cos(a), 1.35 - d * 1.1 + random() * 0.07, d * sin(a)];
  bend(bark, [[0, 0.74, 0], [p[0] * 0.5, 0.97, p[2] * 0.45], p], 0.007, 6, 5);
  cluster(p, 0.29, leaves, 10);
}
emit("tulsi");

for (const x of [-0.183, 0.183])
  for (const z of [-0.183, 0.183])
    turn(
      dark,
      [x, 0, z],
      [
        [0, 0.024],
        [0.04, 0.034],
        [0.143, 0.02],
        [0.18, 0.032],
        [0.205, 0.033],
      ],
      12,
    );
box(wood, [0, 0.215, 0], [0.51, 0.066, 0.51], 0.016);
turn(
  clay,
  [0, 0.248, 0],
  [
    [0, 0],
    [0, 0.135],
    [0.04, 0.166],
    [0.1, 0.215],
    [0.2, 0.254],
    [0.265, 0.261],
    [0.32, 0.25],
    [0.37, 0.22],
    [0.417, 0.148],
    [0.45, 0.115],
    [0.477, 0.117],
    [0.5, 0.14],
    [0.51, 0.115],
    [0.487, 0.096],
    [0.4, 0.1],
    [0.33, 0.17],
    [0.32, 0],
  ],
  48,
);
for (const [y, r, t, m] of [
  [0.296, 0.17, 0.01, red],
  [0.518, 0.259, 0.006, lime],
  [0.548, 0.254, 0.01, red],
  [0.569, 0.249, 0.006, lime],
  [0.62, 0.219, 0.007, lime],
  [0.688, 0.125, 0.006, red],
  [0.745, 0.131, 0.013, clay],
])
  ring(m, [0, y, 0], r, t);
turn(
  brass,
  [0, 0.755, 0],
  [
    [0, 0],
    [0, 0.146],
    [0.009, 0.15],
    [0.019, 0.123],
    [0.024, 0],
  ],
  36,
);
turn(
  brass,
  [0, 0.778, 0],
  [
    [0, 0.037],
    [0.018, 0.059],
    [0.065, 0.079],
    [0.085, 0.075],
    [0.102, 0.059],
    [0.117, 0.045],
    [0.132, 0.049],
    [0.138, 0.063],
    [0.14, 0.053],
    [0.131, 0.042],
    [0.089, 0.04],
    [0.087, 0],
  ],
  32,
);
ring(brass, [0, 0.915, 0], 0.059, 0.004);
emit("matka");
