// Single-channel 8 kHz PCM silence. Even a minute fits under the byte limit.
export function silentWav(seconds: number) {
  const size = Math.round(seconds * 8000) * 2;
  const data = Buffer.alloc(44 + size);
  data.write("RIFF");
  data.writeUInt32LE(36 + size, 4);
  data.write("WAVEfmt ", 8);
  data.writeUInt32LE(16, 16);
  data.writeUInt16LE(1, 20);
  data.writeUInt16LE(1, 22);
  data.writeUInt32LE(8000, 24);
  data.writeUInt32LE(16000, 28);
  data.writeUInt16LE(2, 32);
  data.writeUInt16LE(16, 34);
  data.write("data", 36);
  data.writeUInt32LE(size, 40);
  return new File([new Uint8Array(data)], "sample.wav", { type: "audio/wav" });
}
