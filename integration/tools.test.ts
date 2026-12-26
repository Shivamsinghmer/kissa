import { readFileSync } from "node:fs";
import { it, expect } from "vitest";
import sharp from "sharp";
import { sarvamTools } from "../lib/sarvamTools.server";

const live = it.skipIf(process.env.KISSA_LIVE_TESTS !== "1");
const stories = [
  { objectId: "neem", original: "Dadi planted a tree." },
  { objectId: "radio", original: "We listened to music in the evening." },
];
function provider() {
  if (!process.env.SARVAM_API_KEY || process.env.KISSA_FIXTURE_MODE === "1")
    throw Error("Live configuration required");
  return sarvamTools(process.env.SARVAM_API_KEY, AbortSignal.timeout(150000));
}
function audio() {
  return new File(
    [new Uint8Array(readFileSync("public/demo/nani-neem.wav"))],
    "fiction.wav",
    { type: "audio/wav" },
  );
}
live(
  "Token Factory retrieves the story by meaning",
  async () => {
    expect(
      (await provider().search(stories, "Which plant grew in our yard?")).index,
    ).toBe(0);
  },
  30000,
);
live(
  "Dictate finishes a synthetic Hindi memory",
  async () => {
    const r = await provider().dictate(audio());
    expect(r.raw).toMatch(/नीम|neem/i);
    expect(r.degraded).toBe(false);
    expect(r.text).toBeTruthy();
  },
  35000,
);
live(
  "Document AI reads a generated note",
  async () => {
    const png = await sharp(
      Buffer.from(
        '<svg xmlns="http://www.w3.org/2000/svg" width="1050" height="500"><rect width="100%" height="100%" fill="white"/><text x="40" y="110" font-size="48" fill="black">Dadi planted a mango tree.</text></svg>',
      ),
    )
      .png()
      .toBuffer();
    const r = await provider().document(
      new File([new Uint8Array(png)], "fruit.png", { type: "image/png" }),
      "en",
    );
    expect(r.text).toMatch(/mango/i);
  },
  155000,
);
it.skipIf(
  process.env.KISSA_LIVE_TESTS !== "1" || !process.env.SARVAM_ARCHIVIST_ID,
)(
  "Managed archivist asks a follow-up",
  async () => {
    const r = await provider().archive(
      process.env.SARVAM_ARCHIVIST_ID!,
      stories,
    );
    expect(r.text).toMatch(/\?/);
  },
  60000,
);
live(
  "Content Studio exports a preset-voice English dub",
  async () => {
    const r = await provider().dub(audio(), "en");
    expect(r.audio?.startsWith("data:audio/")).toBe(true);
    expect(r.audio!.length).toBeGreaterThan(1000);
  },
  155000,
);
