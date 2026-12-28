import { expect, test, type Page } from "@playwright/test";
import { build } from "esbuild";

type AudioFixture = Window & {
  calls?: string[];
  track?: MediaStreamTrack;
  grant?: () => void;
};

async function mount(page: Page, mode = "ready") {
  const bundle = await build({
    stdin: {
      resolveDir: process.cwd(), loader: "tsx",
      contents: `
        import { createRoot } from "react-dom/client";
        import { AppProviders } from "./components/i18n/AppProviders";
        import { MemoryPanel } from "./components/memories/MemoryPanel";
        const mode = ${JSON.stringify(mode)};
        const calls = window.calls = [];
        let consent = false, stories = [], first = true, clip, originalId;
        navigator.mediaDevices.getUserMedia = async () => {
          calls.push("mic");
          if (mode === "denied") throw new DOMException("no", "NotAllowedError");
          const context = new AudioContext();
          const destination = context.createMediaStreamDestination();
          const tone = context.createOscillator();
          tone.connect(destination);
          tone.start();
          window.track = destination.stream.getAudioTracks()[0];
          if (mode === "pending") await new Promise(resolve => window.grant = resolve);
          return destination.stream;
        };
        const client = {
          async getMemories() {
            return { stories, questions: [], audio: mode === "off" ? undefined : { consent } };
          },
          async addQuestion() {},
          async setAudioConsent(room, value) {
            calls.push("consent " + value);
            consent = value;
            if (!value) stories = stories.map(s => ({ ...s, audioRef: null }));
            return { consent };
          },
          async uploadRecording(room, object, blob, yes) {
            calls.push("upload " + room + "/" + object);
            if (!consent || !yes || !blob.size) throw Error();
            clip = blob;
            return { audioRef: "private" };
          },
          async addStory(room, object, draft) {
            calls.push(draft.audioRef ? "voice" : "text");
            if (mode === "retry" && first) {
              originalId = draft.requestId;
              first = false;
              throw Error("lost acknowledgement");
            }
            if (originalId && originalId !== draft.requestId) throw Error("new request");
            stories = [{...draft, id:"story", createdAt:"2026-12-26", isMine:true}];
          },
          async getPlaybackUrl(room, id) {
            calls.push("play " + id);
            return { url: URL.createObjectURL(clip) };
          },
          async deleteStory(room, id) { calls.push("delete " + id); stories = []; },
        };
        if (mode === "off") delete client.setAudioConsent;
        const root = createRoot(document.querySelector("main"));
        root.render(<AppProviders live={false}>
          <MemoryPanel target={mode==="tools" ? {id:"bed",walkId:"bed",title:"Charpai",asset:"charpai",interior:false} : undefined} roomId="home" objectId="bed" objectLabel="Charpai"
            client={client} onClose={() => root.unmount()} onChanged={() => {}} />
        </AppProviders>);
      `,
    },
    jsx: "automatic", bundle: true, write: false, outdir: "out",
    define: { "process.env.NODE_ENV": '"production"' },
  });
  await page.route("**/test-voice", route => route.fulfill({
    contentType: "text/html", body: '<meta name="viewport" content="width=device-width"><main></main>',
  }));
  await page.goto("/test-voice");
  for (const file of bundle.outputFiles) {
    if (file.path.endsWith(".css")) await page.addStyleTag({ content: file.text });
    else await page.addScriptTag({ content: file.text });
  }
  await page.getByRole("button", { name: "Add a story" }).click();
  await page.getByRole("textbox").fill("Dadi told us stories here.");
  expect(await calls(page)).toEqual([]);
}

const calls = (page: Page) => page.evaluate(() => (window as AudioFixture).calls ?? []);
const released = (page: Page) => page.evaluate(() => (window as AudioFixture).track?.readyState);
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const record = (page: Page) => page.getByRole("button", { name: /Record a voice note/ });

async function take(page: Page) {
  await record(page).click();
  await expect(button(page, "Save")).toBeDisabled();
  await expect(page.getByRole("timer")).toContainText("0:01");
  await button(page, "Stop recording").click();
  await expect(page.getByRole("checkbox")).not.toBeChecked();
  await expect.poll(() => released(page)).toBe("ended");
  await expect(button(page, "Save with voice")).toBeDisabled();
}

test("Saaras draft review and a dub selection never imply family upload consent",async ({page})=>{
  let sent=0;
  await page.route("**/api/story-tools",route=>route.fulfill({json:{live:true}}));
  await page.route("**/api/memory",route=>{
    sent++;
    return route.fulfill({json:{engine:"saaras",language:"hi",text:"आँगन में नीम था।"}});
  });
  await mount(page,"tools");
  await take(page);
  await page.getByText("Transcribe this take with Saaras").click();
  expect(sent).toBe(0);
  await button(page,"Send recording to Sarvam").click();
  await button(page,"Replace draft with transcript").click();
  expect(sent).toBe(1);
  await expect(page.getByRole("textbox")).toHaveValue("आँगन में नीम था।");
  await expect(page.getByLabel("Language")).toHaveValue("hi");
  await button(page,"Story tools").click();
  await button(page,"Dub a clip").click();
  await button(page,"Use current recording").click();
  await expect(button(page,"Current take selected")).toBeVisible();
  await expect(button(page,"Create dub")).toBeDisabled();
  await expect(button(page,"Save with voice")).toBeDisabled();
  expect(await calls(page)).toEqual(["mic"]);
});

test("a private take needs consent, retries reuse its upload, playback is on demand and consent can be withdrawn", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await mount(page, "retry");
  await take(page);
  await button(page, "Play preview").click();
  await button(page, "Pause preview").click();
  await page.getByRole("checkbox").press("Space");
  await expect(page.getByRole("checkbox")).toBeChecked();
  const story = page.getByRole("textbox");
  await story.clear();
  await expect(button(page, "Save with voice")).toBeDisabled();
  await story.fill("   ");
  await expect(button(page, "Save with voice")).toBeDisabled();
  await story.fill("Dadi told us stories here.");
  await expect(button(page, "Save with voice")).toBeEnabled();
  expect(await calls(page)).toEqual(["mic"]);
  await button(page, "Save with voice").click();
  await button(page, "Retry save").click();
  await expect(button(page, "Play voice note")).toBeVisible();
  expect(await calls(page)).toEqual(["mic", "consent true", "upload home/bed", "voice", "voice"]);
  await button(page, "Play voice note").click();
  await button(page, "Pause voice note").click();
  await button(page, "Play voice note").click();
  await button(page, "Pause voice note").click();
  expect((await calls(page)).slice(-2)).toEqual(["play story", "play story"]);
  await button(page, "Voice privacy").click();
  await expect(page.getByText(/all your recordings/)).toBeVisible();
  await button(page, "Withdraw my consent").click();
  await expect(page.getByText(/Voice sharing withdrawn/)).toBeVisible();
  await expect(button(page, "Play voice note")).toHaveCount(0);
  await expect(page.getByText(/Dadi told us/)).toBeVisible();
  expect((await calls(page)).at(-1)).toBe("consent false");
  await deleteWrittenStory(page);
});

async function deleteWrittenStory(page: Page) {
  page.once("dialog", dialog => dialog.accept());
  await button(page, "Delete story").click();
  await expect(page.getByText("Story removed.")).toBeVisible();
  await expect(page.getByText(/Dadi told us/)).toHaveCount(0);
  expect((await calls(page)).at(-1)).toBe("delete story");
}

test("replacing a recording clears consent and removing it allows a text-only save", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await mount(page);
  await take(page);
  await page.getByRole("checkbox").click();
  await button(page, "Remove recording").click();
  await take(page);
  await button(page, "Remove recording").click();
  await button(page, "Save").click();
  await expect(page.getByText(/Dadi told us/)).toBeVisible();
  expect(await calls(page)).toEqual(["mic", "mic", "text"]);
});

test("deleting an attached voice story needs confirmation", async ({ page }) => {
  await mount(page);
  await take(page);
  await page.getByRole("checkbox").click();
  await button(page, "Save with voice").click();
  const remove = button(page, "Delete story and voice note");
  page.once("dialog", dialog => dialog.dismiss());
  await remove.click();
  await expect(button(page, "Play voice note")).toBeVisible();
  page.once("dialog", dialog => dialog.accept());
  await remove.click();
  await expect(page.getByText("Story removed.")).toBeVisible();
  expect((await calls(page)).at(-1)).toBe("delete story");
});

for (const mode of ["off", "denied", "pending", "cancel"]) {
  test("microphone " + mode + " preserves the written story without sharing audio", async ({ page }) => {
    await mount(page, mode);
    if (mode === "off") await expect(record(page)).toHaveCount(0);
    else {
      await record(page).click();
      if (mode === "denied") await expect(page.getByRole("alert")).toContainText("Microphone");
      else {
        if (mode === "cancel") await expect(button(page, "Stop recording")).toBeVisible();
        await button(page, "Cancel recording").click();
        if (mode === "pending") await page.evaluate(() => (window as AudioFixture).grant?.());
        await expect.poll(() => released(page)).toBe("ended");
      }
    }
    await button(page, "Save").click();
    await expect(page.getByText(/Dadi told us/)).toBeVisible();
    expect(await calls(page)).toEqual(mode === "off" ? ["text"] : ["mic", "text"]);
    if (mode === "off") await deleteWrittenStory(page);
  });
}

test("closing a recording releases the microphone without uploading", async ({ page }) => {
  await mount(page);
  await record(page).click();
  await expect(button(page, "Stop recording")).toBeVisible();
  page.once("dialog", dialog => dialog.accept());
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect.poll(() => released(page)).toBe("ended");
  expect(await calls(page)).toEqual(["mic"]);
});

test("the one-minute deadline stops the microphone without granting consent", async ({ page }) => {
  await mount(page);
  await page.clock.install();
  await record(page).click();
  await expect(button(page, "Stop recording")).toBeVisible();
  await page.waitForTimeout(350);
  await page.clock.fastForward(60_000);
  await expect.poll(() => released(page)).toBe("ended");
  await expect(page.getByRole("checkbox")).not.toBeChecked();
  await expect(button(page, "Save with voice")).toBeDisabled();
  expect(await calls(page)).toEqual(["mic"]);
});
