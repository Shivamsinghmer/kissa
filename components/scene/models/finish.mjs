import sharp from "sharp";
import { mat, random, tau } from "./mesh.mjs";
const { sin, cos, floor, abs, min, max, hypot } = Math;
const clamp = (x) => min(255, max(0, Math.round(x)));
export async function surface(width, height, fn, strength = 1) {
  const pixels = Buffer.alloc(width * height * 3),
    relief = new Float32Array(width * height);
  for (let j = 0; j < height; j++)
    for (let i = 0; i < width; i++) {
      const [rgb, k, h] = fn((i + 0.5) / width, (j + 0.5) / height);
      const n = j * width + i;
      for (let c = 0; c < 3; c++)
        pixels[n * 3 + c] = clamp(((rgb >> ((2 - c) * 8)) & 255) * k);
      relief[n] = h;
    }
  const normals = Buffer.alloc(pixels.length);
  const at = (i, j) =>
    relief[((j + height) % height) * width + ((i + width) % width)];
  for (let j = 0; j < height; j++)
    for (let i = 0; i < width; i++) {
      const u = strength * (at(i - 1, j) - at(i + 1, j)),
        v = strength * (at(i, j + 1) - at(i, j - 1)),
        scale = 127 / hypot(u, v, 1);
      normals.set(
        [128 + u * scale, 128 + v * scale, 128 + scale],
        3 * (j * width + i),
      );
    }
  const encode = (data) =>
    sharp(data, { raw: { width, height, channels: 3 } })
      .jpeg({ quality: 88, chromaSubsampling: "4:4:4" })
      .toBuffer();
  return { color: await encode(pixels), normal: await encode(normals) };
}
export async function paint(w, h, body, mask = false) {
  const color = await sharp(
    Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${body}</svg>`,
    ),
  )
    .png({ palette: true })
    .toBuffer();
  return { color, mask };
}
export const grain = await surface(512, 256, (x, y) => {
  const line =
    y * 224 +
    0.7 * sin(x * tau * 2 + y * 32) +
    1.7 * sin(x * tau + sin(y * 60)) +
    0.6 * sin(y * 154);
  const g =
    sin(line * 2.3) * 0.045 +
    sin(line * 0.55) * 0.09 +
    sin(line * 4.1) * 0.04 +
    0.1 * (random() - 0.5);
  return [0xffffff, 0.86 + g, g * 0.6];
});
export const wood = mat("Oiled sheesham", 0xb86a38, 0.47, 0, grain);
export const dark = mat("Walnut", 0x71391e, 0.5, 0, grain);
export const brass = mat("Aged brass", 0xd79948, 0.34, 0.64);
export const iron = mat("Forged iron", 0x393330, 0.59, 0.52);
export const black = mat("Bakelite", 0x1d1815, 0.36, 0.08);
export const bone = mat("Ivory enamel", 0xffe3aa, 0.49);
export const teal = mat("Peacock enamel", 0x11655d, 0.43, 0.15);
export const red = mat("Lacquer", 0xa42916, 0.39);
export const sand = await surface(256, 256, (x, y) => {
  const n =
    (random() - 0.5) * 0.13 +
    0.025 * sin(78 * x + sin(43 * y)) +
    0.03 * sin(22 * y + sin(x * 32)) +
    0.03 * sin(37 * x - 15 * y);
  return [0xffffff, 0.9 + n, n * 1.3];
});
export const clay = mat("Kiln fired clay", 0xcd6036, 0.94, 0, sand);
export const lime = mat("Lime plaster", 0xffe9bd, 0.96, 0, sand);

export const weave = await surface(
  1024,
  512,
  (x, y) => {
    // Twill with opposing chevrons and indigo/ochre borders
    const u = x * 96,
      v = y * 48,
      i = floor(u),
      j = floor(v);
    const edge = min(i, 95 - i, j, 47 - j);
    const d = (abs((i % 24) - 11.5) + abs((j % 24) - 11.5)) % 12;
    const warp = (i + j + floor(i / 12) * 2) % 4 < 2;
    const a = warp ? u : v,
      b = warp ? v : u;
    const crown = sin(Math.PI * (a % 1)),
      thread = 0.05 * sin(tau * (a * 4 + b * 0.8));
    const color =
      edge < 1
        ? 0xdeb06a
        : edge < 3
          ? 0x184a46
          : edge === 4
            ? 0x9d3424
            : edge < 6
              ? 0xf2d194
              : d < 2
                ? 0x963524
                : d < 4
                  ? 0xffcc7a
                  : d < 7
                    ? 0x186660
                    : 0xeabe7f;
    const k =
      0.68 +
      0.29 * crown +
      thread +
      (random() - 0.5) * 0.12 +
      (warp ? 0.04 : -0.04);
    return [color, k, 0.38 * crown + thread + 0.15 * sin(b * Math.PI)];
  },
  1.6,
);
