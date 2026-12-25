import {
  articulate,
  box,
  put,
  rod,
  turn,
  ring,
  emit,
  bend,
  ball,
  mat,
  tau,
} from "./mesh.mjs";
import {
  wood,
  dark,
  brass,
  black,
  teal,
  red,
  iron,
  bone,
  weave,
  paint,
  grain,
  surface,
} from "./finish.mjs";
import { PlaneGeometry } from "three";

const rope = mat("Jute", 0xe3b875, 0.92);
const post = [
  [0, 0],
  [0, 0.043],
  [0.012, 0.05],
  [0.035, 0.046],
  [0.045, 0.036],
  [0.06, 0.036],
  [0.068, 0.05],
  [0.09, 0.048],
  [0.1, 0.038],
  [0.14, 0.031],
  [0.225, 0.041],
  [0.24, 0.049],
  [0.255, 0.044],
  [0.27, 0.037],
  [0.284, 0.048],
  [0.31, 0.058],
  [0.33, 0.056],
  [0.36, 0.043],
  [0.4, 0.05],
  [0.48, 0.058],
  [0.492, 0.06],
  [0.5, 0.047],
  [0.52, 0.047],
  [0.532, 0.053],
  [0.55, 0.044],
  [0.56, 0.018],
  [0.56, 0],
];
for (const side of [-1, 1]) {
  const x = 0.94 * side,
    z = 0.41 * side;
  for (const z of [-0.41, 0.41]) {
    turn(wood, [x, 0, z], post, 16);
    for (const [y, r, m] of [
      [0.048, 0.037, red],
      [0.088, 0.048, teal],
      [0.238, 0.049, red],
      [0.26, 0.043, brass],
      [0.31, 0.058, teal],
      [0.501, 0.049, brass],
      [0.53, 0.053, red],
    ])
      ring(m, [x, y, z], r, 0.005, undefined, 14);
  }
  rod(dark, [-0.92, 0.444, z], [0.92, 0.444, z], 0.043);
  rod(wood, [x, 0.444, -0.4], [x, 0.444, 0.4], 0.042);
  for (let i = 0; i < 46; i++) {
    const u = -0.845 + i * 0.0375;
    ring(
      i % 11 < 2 ? teal : rope,
      [u, 0.444, z],
      0.047,
      0.012,
      [0, Math.PI / 2, 0],
      10,
    );
  }
  for (let i = 0; i < 19; i++) {
    ring(rope, [x, 0.444, -0.34 + i * 0.0375], 0.046, 0.011, [0, 0, 0], 10);
  }
}
const fabric = mat("Diamond twill", 0xffffff, 0.96, 0, weave);
box(fabric, [-0.06, 0.476, 0], [1.77, 0.025, 0.854], 0.009);
for (let i = 0; i < 31; i++) {
  const z = (i - 15) * 0.023;
  rod(
    rope,
    [0.818, 0.48, z],
    [0.948, 0.482, z + (i % 2 ? -0.014 : 0.014)],
    0.006,
    0.006,
    6,
  );
}
for (const z of [-0.386, 0.386])
  rod(red, [-0.86, 0.49, z], [0.825, 0.49, z], 0.005);
emit("charpai");

const grille = mat(
  "Woven speaker cloth",
  0xffffff,
  0.89,
  0,
  await surface(
    384,
    320,
    (x, y) => {
      const a = Math.sin(x * 48 * tau),
        b = Math.cos(y * 40 * tau);
      const k = 0.63 + 0.32 * a * b + 0.13 * a;
      return [0xe0b878, k, k * 0.45];
    },
    1.2,
  ),
);
let dial = '<rect width="640" height="264" rx="14" fill="#152e2c"/>';
for (let i = 0; i < 41; i++) {
  const x = 24 + i * 14.8;
  dial += `<path d="M${x} 104v${i % 5 ? 18 : 38} M${x} 164v${i % 5 ? -12 : -20}" stroke="#ffd07d" stroke-width="3"/>`;
  if (i % 5 === 0)
    dial += `<text x="${x}" y="88" fill="#f5deb3" text-anchor="middle" font-size="26">${540 + i * 25}</text>`;
}
dial +=
  '<path d="M20 135h600" stroke="#e2a45b" stroke-width="4"/><path d="M416 42v169" stroke="#f75323" stroke-width="7"/><text x="320" y="222" fill="#ffd189" font-size="32" text-anchor="middle" letter-spacing="11">K I S S A</text>';
const scale = mat("AM dial", 0xffffff, 0.25, 0.09, await paint(640, 264, dial));
function face(m, x, y, z, w, h) {
  put(m, new PlaneGeometry(w, h), [x, y, z]);
}
for (const x of [-0.28, 0.28])
  for (const z of [-0.085, 0.085])
    box(black, [x, 0.018, z], [0.094, 0.036, 0.07], 0.01);
box(dark, [0, 0.231, -0.028], [0.8, 0.41, 0.272], 0.036);
box(brass, [0, 0.23, 0.107], [0.761, 0.369, 0.027], 0.013);
box(black, [0, 0.23, 0.119], [0.743, 0.351, 0.02], 0.009);
box(wood, [0, 0.23, 0.13], [0.73, 0.34, 0.014], 0.006);
box(brass, [-0.158, 0.23, 0.139], [0.384, 0.316, 0.018], 0.009);
face(grille, -0.158, 0.23, 0.149, 0.363, 0.297);
for (let i = 0; i < 6; i++)
  box(dark, [-0.158, 0.117 + i * 0.045, 0.151], [0.366, 0.006, 0.006]);
box(brass, [0.196, 0.3, 0.14], [0.303, 0.14, 0.016], 0.008);
face(scale, 0.196, 0.3, 0.15, 0.287, 0.122);
for (const x of [0.106, 0.286]) {
  for (const [r, z, m] of [
    [0.056, 0.143, brass],
    [0.047, 0.147, black],
    [0.035, 0.155, bone],
    [0.022, 0.159, brass],
  ])
    rod(m, [x, 0.146, 0.136], [x, 0.146, z + 0.004], r, r, 28);
  box(black, [x, 0.169, 0.164], [0.004, 0.018, 0.002]);
}
for (let i = 0; i < 6; i++)
  box(
    i === 1 ? red : bone,
    [0.136 + i * 0.024, 0.439, 0.051],
    [0.021, 0.028, 0.033],
    0.003,
  );
for (const x of [-0.24, 0.24])
  box(brass, [x, 0.445, -0.031], [0.04, 0.034, 0.057], 0.006);
bend(
  black,
  [
    [-0.24, 0.445, -0.031],
    [-0.219, 0.479, -0.031],
    [-0.14, 0.48, -0.031],
    [0.14, 0.48, -0.031],
    [0.219, 0.479, -0.031],
    [0.24, 0.445, -0.031],
  ],
  0.016,
);
for (let i = 0; i < 8; i++)
  box(black, [0, 0.12 + i * 0.026, -0.164], [0.54, 0.009, 0.002]);
emit("radio");

const lacquer = mat("Indigo painted planks", 0x2f646f, 0.54, 0, grain);
for (const x of [-0.49, 0.49])
  for (const z of [-0.244, 0.244])
    box(iron, [x, 0.039, z], [0.116, 0.075, 0.112], 0.012);
box(lacquer, [0, 0.273, 0], [1.16, 0.45, 0.583], 0.014);
box(dark, [0, 0.495, 0], [1.164, 0.021, 0.59], 0.008);
for (const side of [-1, 1]) {
  const z = side * 0.299;
  for (const x of [-0.544, -0.36, 0.36, 0.544]) {
    box(brass, [x, 0.269, z], [0.049, 0.436, 0.014], 0.005);
    for (const y of [0.081, 0.218, 0.399])
      ball(iron, [x, y, z + side * 0.008], [0.008, 0.008, 0.004]);
  }
  for (const y of [0.07, 0.48])
    box(brass, [0, y, z], [1.176, 0.018, 0.016], 0.004);
  box(brass, [side * 0.584, 0.33, 0], [0.015, 0.09, 0.222], 0.005);
  bend(
    iron,
    [
      [0.595 * side, 0.34, -0.08],
      [0.62 * side, 0.266, -0.072],
      [0.62 * side, 0.266, 0.072],
      [0.595 * side, 0.34, 0.08],
    ],
    0.011,
  );
}
box(brass, [0, 0.455, 0.313], [0.108, 0.17, 0.02], 0.009);
ring(iron, [0, 0.427, 0.337], 0.03, 0.008, [0, 0, 0]);
box(brass, [0, 0.393, 0.339], [0.084, 0.071, 0.036], 0.012);
rod(black, [0, 0.393, 0.354], [0, 0.393, 0.36], 0.007);
articulate("Lid", [0, 0.497, -0.295], () => {
  box(lacquer, [0, 0.559, 0], [1.17, 0.106, 0.59], 0.02);
  for (const side of [-1, 1]) {
    const z = side * 0.299;
    for (const x of [-0.544, -0.36, 0.36, 0.544]) {
      box(brass, [x, 0.559, z], [0.049, 0.111, 0.014], 0.005);
      for (const y of [0.527, 0.58])
        ball(iron, [x, y, z + side * 0.008], [0.008, 0.008, 0.004]);
      if (side === 1) box(brass, [x, 0.614, 0], [0.049, 0.012, 0.593], 0.004);
    }
    for (const y of [0.516, 0.596])
      box(brass, [0, y, z], [1.176, 0.018, 0.016], 0.004);
  }
});
emit("trunk");
