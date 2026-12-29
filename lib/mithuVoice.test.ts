import { expect, test } from "vitest";
import { mithuVoice } from "./mithuVoice";

test("Mithu raises pitch while keeping PCM length and phase between chunks", () => {
  const wave = Int16Array.from({ length: 16000 }, (_, n) =>
    Math.round(12000 * Math.sin((n * 2 * Math.PI * 200) / 16000)),
  );
  const source = new Uint8Array(wave.buffer);
  const original = source.slice();
  const result = mithuVoice()(source, 16000);
  expect(source).toEqual(original);
  expect(result.length).toBe(source.length);
  const split = mithuVoice();
  const joined = new Uint8Array(source.length);
  for (let offset = 0; offset < source.length; offset += 642) {
    joined.set(split(source.subarray(offset, offset + 642), 16000), offset);
  }
  expect(joined).toEqual(result);
  const output = new Int16Array(result.buffer);
  const cycles = output.reduce(
    (n, s, i) => n + Number(i > 0 && s > 0 && output[i - 1] <= 0),
    0,
  );
  expect(cycles).toBeGreaterThan(280);
  expect(cycles).toBeLessThan(300);
  expect(Math.max(...output)).toBeLessThanOrEqual(12000);
});
test("new calls start silent and unsupported formats pass through", () => {
  const silent = new Uint8Array(960);
  const shift = mithuVoice();
  expect(shift(silent, 16000)).toEqual(silent);
  expect(shift(silent, 22050)).toBe(silent);
  const odd = new Uint8Array(9);
  expect(shift(odd, 16000)).toBe(odd);
});
