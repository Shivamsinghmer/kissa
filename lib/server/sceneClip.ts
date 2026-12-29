import { ADTS, BufferSource, FLAC, Input, MP3, MP4, OGG, WAVE, WEBM } from "mediabunny";

// Read the media packets, including WebM recordings with no duration header.
// Only accept self-contained files. Never resolve a playlist or external URL.
export async function shortSceneClip(file: File) {
  if (!file.size || file.size > 3_900_000 || !file.type.startsWith("audio/"))
    return false;
  const input = new Input({
    source: new BufferSource(await file.arrayBuffer()),
    formats: [WAVE, WEBM, MP4, OGG, MP3, FLAC, ADTS],
  });
  try {
    const tracks = await input.getTracks();
    if (tracks.length !== 1 || !tracks[0].isAudioTrack()) return false;
    const track = tracks[0];
    const start = await track.getFirstTimestamp();
    const end = await track.computeDuration();
    return end > start && end - start < 30;
  } catch {
    return false;
  } finally {
    input.dispose();
  }
}
