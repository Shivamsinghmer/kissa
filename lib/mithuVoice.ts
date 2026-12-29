// Sarvam streams mono 16 kHz signed PCM. Brighten only Mithu's playback.
// A moving read head raises pitch. Periodically jump back one matching
// waveform period and crossfade, keeping exactly one output sample per input.
// Keeping chunk lengths unchanged avoids gaps in the SDK's playback queue.
export function mithuVoice() {
  const ring = new Int16Array(1024);
  const mask = ring.length - 1;
  const blend = 80; // 5 ms
  const ratio = 1.46;
  let write = 0,
    read = -260,
    skip = 0,
    fade = 0;
  function sample(at: number) {
    const i = Math.floor(at),
      frac = at - i;
    return ring[i & mask] * (1 - frac) + ring[(i + 1) & mask] * frac;
  }
  function period(start: number) {
    let best = 128,
      minimum = Infinity;
    // Search 4–16 ms of recent speech, matching the next overlap.
    for (let lag = 64; lag <= 256; lag++) {
      let error = 0;
      for (let k = 0; k < 100; k += 2) {
        const delta = ring[(start + k) & mask] - ring[(start + k - lag) & mask];
        error += delta * delta;
        if (error >= minimum) break;
      }
      if (error < minimum) {
        minimum = error;
        best = lag;
      }
      if (!minimum) break;
    }
    return best;
  }
  return (bytes: Uint8Array, rate: number) => {
    if (rate !== 16000 || bytes.byteLength % 2) return bytes;
    const input = new DataView(
      bytes.buffer,
      bytes.byteOffset,
      bytes.byteLength,
    );
    const output = new Int16Array(bytes.byteLength / 2);
    for (let i = 0; i < output.length; i++) {
      ring[write++ & mask] = input.getInt16(i * 2, true);
      if (!fade && write - read <= 112) {
        skip = period(Math.floor(read));
        fade = blend;
      }
      let value = sample(read);
      if (fade) {
        const mix = fade / blend;
        value = value * mix + sample(read - skip) * (1 - mix);
        if (--fade === 0) read -= skip;
      }
      output[i] = Math.round(value);
      read += ratio;
    }
    return new Uint8Array(output.buffer);
  };
}
