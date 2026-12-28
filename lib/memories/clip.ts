// Browsers record WebM/OGG. Content Studio accepts PCM WAV. Never replace
// the original take, which stays available for separate family consent.
export async function spokenClip(blob: Blob) {
  const rate = 16000;
  const ctx = new OfflineAudioContext(1, 1, rate);
  const clip = await ctx.decodeAudioData(await blob.arrayBuffer());
  if (!clip.length || clip.duration > 30) throw Error();
  const buf = new ArrayBuffer(44 + 2 * clip.length);
  const view = new DataView(buf);
  function word(at: number, value: string) {
    for (let i = 0; i < value.length; i++)
      view.setUint8(at + i, value.charCodeAt(i));
  }
  word(0, "RIFF");
  view.setUint32(4, buf.byteLength - 8, true);
  word(8, "WAVEfmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, rate, true);
  view.setUint32(28, 2 * rate, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  word(36, "data");
  view.setUint32(40, buf.byteLength - 44, true);
  const samples = clip.getChannelData(0);
  samples.forEach((v, i) =>
    view.setInt16(44 + 2 * i, Math.max(-1, Math.min(1, v)) * 32767, true),
  );
  return new File([buf], "take.wav", { type: "audio/wav" });
}
