import { expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { defaultHome } from "../lib/placement/home";
import { POST as speak } from "../app/api/voice/route";
import { POST } from "../app/api/memory/route";
import { createClient } from "@supabase/supabase-js";

const live = it.skipIf(process.env.KISSA_LIVE_TESTS !== "1");
async function memory(fields: Record<string, string | File>) {
  if (!process.env.SARVAM_API_KEY || process.env.KISSA_FIXTURE_MODE === "1")
    throw Error("Live Sarvam configuration required");
  const body = new FormData();
  for (const [name, value] of Object.entries(fields)) body.set(name, value);
  const result = await POST(
    new Request("http://localhost/api/memory", { method: "POST", body }),
  );
  expect(result.status).toBe(200);
  return result.json();
}
live("105B proposes a furnished house with a radio from Hindi", async () => {
  const result = await memory({
    text:"शहर में बाईं ओर शयनकक्ष, दाईं ओर रसोई, आँगन में एक रेडियो था।",
    home:JSON.stringify(defaultHome),
  });
  expect(result.home).toMatchObject({setting:"city", left:"bedroom", right:"kitchen", back:"living"});
  expect(result.actions).toContain("radio");
}, 25000);

live("Bulbul reads a fictional Hindi story without storing audio", async () => {
  const res = await speak(new Request("http://localhost/api/voice", {method:"POST",
    body: JSON.stringify({language:"hi",text:"दादी के आँगन में एक छोटा रेडियो था।"})}));
  expect(res.status).toBe(200);
  expect(res.headers.get("cache-control")).toContain("no-store");
  expect((await res.arrayBuffer()).byteLength).toBeGreaterThan(44);
}, 25000);

live(
  "105B recognizes a Hindi scene",
  async () => {
    const { actions } = await memory({ text: "आँगन में एक नीम का पेड़ था।" });
    expect(actions).toEqual(expect.arrayContaining(["floor", "neem"]));
  },
  25000,
);
live(
  "Translate renders Hindi in English",
  async () => {
    const { caption } = await memory({
      text: "आँगन में एक रेडियो था।",
      translate: "yes",
      target: "en",
    });
    expect(caption).toMatch(/radio/i);
  },
  25000,
);
live(
  "Saaras transcribes a synthetic clip",
  async () => {
    const clip = readFileSync("private/courtyard.wav");
    const { text } = await memory({
      file: new File([new Uint8Array(clip)], "courtyard.wav", {
        type: "audio/wav",
      }),
    });
    expect(text).toMatch(/courtyard|radio|tree/i);
  },
  25000,
);
live(
  "Tamil speech text can be captioned directly in Urdu",
  async () => {
    const { caption } = await memory({
      text: "எங்கள் வீட்டில் ஒரு முற்றம் இருந்தது.",
      translate: "yes",
      source: "ta",
      target: "ur",
    });
    expect(caption).toMatch(/\p{Script=Arabic}/u);
  },
  25000,
);

// One fictional memory, sent through the same handler as the studio. This
// checks script coverage, not linguistic accuracy or speech synthesis.
const captionScripts = {
  hi: /\p{Script=Devanagari}/u,
  bn: /\p{Script=Bengali}/u,
  gu: /\p{Script=Gujarati}/u,
  kn: /\p{Script=Kannada}/u,
  ml: /\p{Script=Malayalam}/u,
  or: /\p{Script=Oriya}/u,
  pa: /\p{Script=Gurmukhi}/u,
  ta: /\p{Script=Tamil}/u,
  te: /\p{Script=Telugu}/u,
  ur: /\p{Script=Arabic}/u,
};
for (const [target, script] of Object.entries(captionScripts)) {
  live(
    "English family memory gets a caption in " + target,
    async () => {
      const { caption } = await memory({
        text: "Grandmother kept a radio beside the window.",
        translate: "yes",
        source: "en",
        target,
      });
      expect(caption).toMatch(script);
    },
    25000,
  );
}
function supabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;
  if (
    !/^https:\/\/[a-z0-9]+\.supabase\.co\/?$/.test(url) ||
    !key?.startsWith("sb_publishable_")
  )
    throw Error("Check Supabase configuration");
  return { url, key };
}
live(
  "Supabase Auth accepts the publishable key and email is enabled",
  async () => {
    const { url, key } = supabase();
    const result = await fetch(new URL("/auth/v1/settings", url), {
      headers: { apikey: key },
      signal: AbortSignal.timeout(12000),
    });
    expect(result.status).toBe(200);
    expect((await result.json()).external.email).toBe(true);
  },
  15000,
);
live(
  "rooms denies unauthenticated reads",
  async () => {
    const { url, key } = supabase();
    const db = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { error } = await db.from("rooms").select("id").limit(0);
    expect(error?.code).toBe("42501");
  },
  25000,
);
live(
  "Translate renders English in Hindi",
  async () => {
    const { caption } = await memory({
      text: "There was a radio in the courtyard.",
      translate: "yes",
      target: "hi",
    });
    expect(caption).toMatch(/रेडियो/);
  },
  25000,
);
live(
  "105B extracts two beds in Hinglish",
  async () => {
    const { actions } = await memory({
      text: "Neem ke ped ke neeche do charpai thi.",
    });
    expect(actions.filter((x: string) => x === "charpai")).toHaveLength(2);
    expect(actions).toContain("neem");
  },
  25000,
);

live("Prism asks for clarification when the speaker denies an object was there", async () => {
  const answer = await memory({ text: "There was no radio in the room." });
  expect(answer).toEqual({ actions: [], clarification: "absence", engine: "prism" });
}, 25000);
