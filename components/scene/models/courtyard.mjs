import {
  articulate,
  box,
  turn,
  rod,
  bend,
  mat,
  emit,
  ring,
  random,
} from "./mesh.mjs";
import { brass, teal, black, iron, clay, sand, surface } from "./finish.mjs";
const zinc = mat("Galvanised zinc", 0x9faca9, 0.44, 0.6, sand);
const mint = mat("Worn verdigris", 0x479698, 0.59, 0.31, sand);
const stone = mat("Cement", 0xb7aa8f, 0.98, 0, sand);
box(stone, [0, 0.043, 0], [1.26, 0.086, 0.71], 0.021);
const x = 0.167;
turn(
  teal,
  [x, 0.086, 0],
  [
    [0, 0.159],
    [0.04, 0.159],
    [0.056, 0.119],
    [0.103, 0.089],
    [0.68, 0.073],
    [0.718, 0.118],
    [0.763, 0.118],
    [0.77, 0.104],
    [1.08, 0.104],
    [1.09, 0.12],
    [1.129, 0.12],
    [1.175, 0.081],
    [1.18, 0],
  ],
  24,
);
for (const y of [0.14, 0.294, 0.783, 0.83, 1.18])
  ring(mint, [x, y, 0], y === 0.294 ? 0.084 : 0.119, 0.012);
for (const z of [-0.062, 0.062])
  box(mint, [x, 1.321, z], [0.128, 0.228, 0.037], 0.018);
rod(iron, [x, 1.396, -0.098], [x, 1.396, 0.098], 0.03, 0.03, 8);
rod(zinc, [x - 0.093, 1.237, 0], [x - 0.093, 1.417, 0], 0.018);
articulate("Lever", [x, 1.396, 0], () => {
  bend(
    teal,
    [
      [0.023, 1.411, 0],
      [0.196, 1.403, 0],
      [0.437, 1.283, 0],
      [0.608, 1.055, 0],
    ],
    0.028,
  );
  rod(black, [0.51, 1.193, 0], [0.64, 1.005, 0], 0.036);
});
rod(mint, [x, 0.965, 0], [0.027, 0.965, 0], 0.083);
bend(
  teal,
  [
    [0.052, 0.965, 0],
    [-0.153, 0.965, 0],
    [-0.337, 0.96, 0],
    [-0.351, 0.828, 0],
  ],
  0.048,
);
ring(mint, [-0.351, 0.827, 0], 0.05, 0.009);
rod(black, [-0.351, 0.827, 0], [-0.351, 0.818, 0], 0.04);
for (const side of [-1, 1])
  for (const z of [-0.09, 0.09])
    rod(
      zinc,
      [x + side * 0.09, 0.123, z],
      [x + side * 0.09, 0.15, z],
      0.019,
      0.019,
      6,
    );
turn(
  zinc,
  [-0.35, 0.086, 0],
  [
    [0, 0],
    [0, 0.14],
    [0.35, 0.184],
    [0.36, 0.185],
    [0.36, 0.18],
    [0.01, 0.135],
    [0.01, 0],
  ],
  32,
);
for (const y of [0.1, 0.153, 0.39, 0.445])
  ring(zinc, [-0.35, y, 0], 0.14 + 0.125 * (y - 0.086), 0.009);
bend(
  iron,
  [
    [-0.35, 0.406, -0.18],
    [-0.2, 0.345, -0.166],
    [-0.151, 0.265, 0],
    [-0.2, 0.345, 0.166],
    [-0.35, 0.406, 0.18],
  ],
  0.006,
);
emit("pump");

const mortar = mat("Sandstone grout", 0x91644c, 0.96, 0, sand);
const tiles = mat(
  "Hand laid kota sandstone",
  0xffffff,
  0.9,
  0,
  await surface(1024, 768, (x, y) => {
    const u = x * 16,
      v = y * 12;
    const edge = Math.min(u % 1, v % 1, 1 - (u % 1), 1 - (v % 1));
    const shade =
      0.95 + 0.048 * Math.cos(13 * Math.floor(u) + 4 * Math.floor(v));
    const n =
      0.068 * (random() - 0.5) +
      0.02 * Math.sin(106 * x + Math.sin(y * 28) * 6) +
      0.018 * Math.sin(x * 42 + y * 64);
    const bevel = Math.min(1, edge * 50);
    return [0xe4af80, (0.64 + 0.36 * bevel) * shade + n, bevel * 0.3 + n * 1.6];
  }),
);
box(mortar, [0, -0.086, 0], [8, 0.128, 6], 0.012);
box(tiles, [0, -0.014, 0], [8, 0.028, 6], 0.009);
emit("floor");

const washed = mat(
  "Ochre limewash",
  0xffffff,
  0.98,
  0,
  await surface(768, 192, (x, y) => {
    const n =
      (random() - 0.5) * 0.1 +
      0.03 * Math.sin(131 * x + Math.sin(y * 14)) +
      0.02 * Math.sin(51 * x + y * 38) +
      0.035 * Math.sin(67 * x - y * 11);
    return [0xffdda5, 0.97 + n - 0.15 * y ** 3 - 0.12 * (1 - y) ** 12, n];
  }),
);
box(washed, [0, 0.981, 0], [8, 1.96, 0.14], 0.01);
box(clay, [0, 0.18, 0], [7.998, 0.36, 0.15], 0.008);
box(mortar, [0, 0.402, 0], [7.994, 0.024, 0.146], 0.003);
box(mortar, [0, 1.938, 0], [8, 0.075, 0.15]);
for (let i = 0; i < 20; i++)
  box(clay, [-3.8 + i * 0.4, 1.956, 0], [0.397, 0.088, 0.16], 0.008);
emit("wall");
