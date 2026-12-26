import { chromium } from "@playwright/test";
import { expect, it, vi } from "vitest";
import { resolve } from "node:path";
import { readFileSync } from "node:fs";
import { GET } from "../app/api/interview/[...path]/route";
import { configuration } from "../lib/server/memoryAccess";

// Only the caller is simulated. Sarvam signs the session and processes the
// fictional clip. The browser sees no API key and cannot use a real microphone.
vi.mock("../lib/server/session", () => ({
  requireCaller: async () => ({ userId: "synthetic" }),
}));
const { voice } = configuration();
it.skipIf(process.env.KISSA_LIVE_TESTS !== "1" || !voice)(
  "Voice Agents plays audio and captures a synthetic answer",
  async () => {
    const browser = await chromium.launch({
      channel: "chrome",
      args: [
        "--use-fake-device-for-media-stream",
        "--use-fake-ui-for-media-stream",
        "--use-file-for-fake-audio-capture=" +
          resolve("public/demo/nani-neem.wav"),
        "--autoplay-policy=no-user-gesture-required",
      ],
    });
    try {
      const page = await browser.newPage();
      await page.route("http://127.0.0.1/**", async (route) => {
        const url = route.request().url();
        if (url.endsWith("/sdk.js"))
          return route.fulfill({
            path: resolve("components/studio/interview.generated.js"),
            contentType: "application/javascript",
          });
        if (url.includes("/api/interview/")) {
          const res = await GET(new Request(url));
          return route.fulfill({
            status: res.status,
            body: await res.text(),
            contentType: "application/json",
          });
        }
        return route.fulfill({
          contentType: "text/html",
          body: '<title>Interview test</title><script type="module">import * as sdk from "/sdk.js";window.sdk=sdk</script>',
        });
      });
      await page.goto("http://127.0.0.1/");
      const pcm = readFileSync("public/demo/nani-neem.wav");
      const samples = Array.from(
        { length: Math.floor((((pcm.length - 44) / 2) * 16000) / 22050) },
        (_, i) => pcm.readInt16LE(44 + 2 * Math.floor((i * 22050) / 16000)),
      );
      const outcome = await page.evaluate(
        async ({ voice, samples }) => {
          const sdk = (
            window as unknown as {
              sdk: typeof import("@sarvam/voice-agents-sdk/browser");
            }
          ).sdk;
          let spoken = false,
            heard = false;
          const audio = new sdk.BrowserAudioInterface();
          const start = audio.start.bind(audio);
          let cursor = -7 * 16000;
          audio.start = async (cb) =>
            start(async (bytes, frames) => {
              const data = new Int16Array(bytes.length / 2);
              for (let i = 0; i < data.length; i++)
                data[i] = samples[cursor++] ?? 0;
              await cb(new Uint8Array(data.buffer), frames);
            });
          const play = audio.output.bind(audio);
          audio.output = async (bytes: Uint8Array, rate: number) => {
            if (bytes.length) spoken = true;
            await play(bytes, rate);
          };
          const agent = new sdk.ConversationAgent({
            apiKey: "",
            baseUrl: "/api/interview/",
            config: {
              ...voice,
              user_identifier: crypto.randomUUID(),
              user_identifier_type: "custom",
              interaction_type: sdk.InteractionType.CALL,
              input_sample_rate: 16000,
              output_sample_rate: 16000,
            },
            audioInterface: audio,
            transcriptCallback: async (m: {
              role: string;
              content: string;
            }) => {
              if (m.role === "user" && m.content.trim()) heard = true;
            },
          });
          try {
            await agent.start();
            const connected = await agent.waitForConnect(18);
            for (let i = 0; i < 100 && connected && (!heard || !spoken); i++)
              await new Promise((r) => setTimeout(r, 250));
            return { connected, spoken, heard, ...(heard ? {} : { cursor }) };
          } catch (e) {
            return {
              connected: false,
              spoken,
              heard,
              cursor,
              reason: (e as Error).name,
            };
          } finally {
            await agent.stop().catch(() => {});
          }
        },
        { voice: voice!, samples },
      );
      expect(outcome).toEqual({ connected: true, spoken: true, heard: true });
    } finally {
      await browser.close();
    }
  },
  55000,
);
