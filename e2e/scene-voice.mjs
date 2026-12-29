/** Run with node e2e/scene-voice.mjs after next build. No credentials or microphone. */
import { createServer } from "node:http";
import next from "next";
import { chromium, expect } from "@playwright/test";

process.env.KISSA_FIXTURE_MODE = "0";
process.env.SARVAM_API_KEY = "unused-local-test";
process.env.NEXT_PUBLIC_SUPABASE_URL = "";
process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "";
const app = next({ dev: false, hostname: "127.0.0.1" });
await app.prepare();
const server = createServer(app.getRequestHandler());
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
let browser;
try {
  const origin = "http://127.0.0.1:" + server.address().port;
  browser = await chromium.launch({
    channel: "chrome",
    args: ["--use-fake-device-for-media-stream", "--enable-unsafe-swiftshader"],
  });
  const context = await browser.newContext({ permissions: ["microphone"] });
  const page = await context.newPage();
  let uploads = 0;
  await page.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) return route.abort();
    if (url.pathname !== "/api/memory") return route.continue();
    if (route.request().postDataBuffer()?.includes('name="file"')) {
      uploads++;
      if (uploads === 1)
        return route.fulfill({ status: 503, json: { error: "Offline" } });
      return route.fulfill({ json: { text: "आँगन में रेडियो था" } });
    }
    return route.fulfill({
      json: { caption: "There was a radio in the courtyard." },
    });
  });
  await page.addInitScript(() => {
    const open = navigator.mediaDevices.getUserMedia.bind(
      navigator.mediaDevices,
    );
    navigator.mediaDevices.getUserMedia = async (options) => {
      const stream = await open(options);
      window.testTracks = stream.getTracks();
      return stream;
    };
  });
  const press = (name) =>
    page.getByRole("button", { name, exact: true }).click({ timeout: 8000 });
  const released = () =>
    expect
      .poll(() =>
        page.evaluate(() =>
          window.testTracks.every((t) => t.readyState === "ended"),
        ),
      )
      .toBe(true);
  await page.goto(origin + '/demo');
  const language = page.getByRole("combobox", { name: "Language", exact: true });
  const clip = page.locator('input[type="file"][aria-describedby="scene-audio-notice"]');
  await language.selectOption("hi");
  await expect(clip).toHaveAccessibleName(/Sarvam को भेजने/);
  await expect(clip).toHaveAccessibleDescription(/चुनी हुई आवाज़/);
  await language.selectOption("ta");
  await expect(clip).toHaveAccessibleName(/Sarvam-க்கு/);
  await expect(clip).toHaveAccessibleDescription(/30 வினாடி/);
  await language.selectOption("en");
  await expect(clip).toHaveAccessibleName(/Choose audio under 30 seconds/);
  expect(uploads).toBe(0);
  await press("Record scene command");
  await expect(
    page.getByRole("button", { name: "Stop recording" }),
  ).toBeVisible();
  await press("Cancel recording");
  await released();
  await press("Record scene command");
  await expect(
    page.getByRole("button", { name: "Stop recording" }),
  ).toBeVisible();
  expect(uploads).toBe(0);
  await press("Stop recording");
  await released();
  await press("Retry clip");
  const input = page.getByRole("textbox");
  await expect(input).toHaveValue("आँगन में रेडियो था");
  await input.fill("आँगन में एक रेडियो था");
  await page.getByTitle("Translate Hindi / English").click();
  await expect(
    page.getByText("There was a radio in the courtyard."),
  ).toBeVisible();
  await expect(input).toHaveValue("आँगन में एक रेडियो था");
  expect(uploads).toBe(2);
  // Narration pauses on the highlighted object while the last clip is reviewed.
  await press("Sample courtyard");
  await page.getByTitle("Play the room").click();
  const card = page.locator(".voice-card");
  await expect(card.getByText("Nani", { exact: true })).toBeVisible();
  const mic = card.getByRole("button", { name: "Hold to speak" });
  await mic.focus();
  await page.keyboard.down("Space");
  await expect(card.getByText("Listening…")).toBeVisible();
  await page.waitForTimeout(1200);
  await page.keyboard.up("Space");
  await released();
  await expect(page.getByTitle("Play the room")).toHaveAttribute(
    "aria-pressed",
    "false",
  );
  await expect(card.getByText("आँगन में रेडियो था", { exact: true })).toBeVisible();
  await press("Keep what I said");
  await expect(card.getByText("You", { exact: true })).toBeVisible();
  await card.getByRole("button", { name: "Close" }).click();
  await press("Exit sample");
  await context.grantPermissions([], { origin });
  await press("Record scene command");
  await expect(page.getByText("Voice unavailable. Try typing.")).toBeVisible();
  await expect(input).toBeEditable();
  console.log(
    "Passed fake microphone cancel, retry, track release, correction, translation and denial.",
  );
} finally {
  await browser?.close();
  server.close();
  await app.close();
}
