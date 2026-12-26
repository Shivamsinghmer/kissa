import { expect, test, type Page } from "@playwright/test";
import { resolve } from "node:path";
import { build } from "esbuild";

type MemoryWindow = Window & {
  memoryResolvers?: Record<string, (result: unknown) => void>;
};

test("opens object memories from the saved room scene with scoped IDs", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/room/demo-home");
  await page.getByRole("button", { name: "Try a furnished courtyard" }).click();
  await page.getByRole("button", { name: "Keep changes" }).click();
  await expect(page.getByText("Revision 1", { exact: true })).toBeVisible();

  const objectPicker = page.getByLabel("Select object");
  await objectPicker.selectOption("neem-1");
  const memoriesButton = page.getByRole("button", { name: "Open memories" });
  await expect(memoriesButton).toBeVisible();
  await page.getByRole("button", { name: "Right 25 cm" }).click();
  await expect(page.getByRole("button", { name: "Keep changes" })).toBeVisible();
  await expect(memoriesButton).toHaveCount(0);
  await page.getByRole("button", { name: "Discard", exact: true }).click();
  await expect(memoriesButton).toBeVisible();
  await memoriesButton.click();

  const neemPanel = page.getByRole("dialog", { name: "Neem tree" });
  await expect(neemPanel.getByText("Who planted it?")).toBeVisible();
  const desktopBounds = await neemPanel.boundingBox();
  if (!desktopBounds) throw new Error("Memory panel has no visible bounds.");
  expect(desktopBounds.x).toBeGreaterThan(0);
  expect(desktopBounds.x + desktopBounds.width).toBeCloseTo(1280, 0);
  expect(desktopBounds.height).toBeCloseTo(800, 0);
  const storiesTab = neemPanel.getByRole("tab", { name: /Stories/ });
  const questionsTab = neemPanel.getByRole("tab", { name: /Questions/ });
  await expect(questionsTab).toHaveAttribute("aria-selected", "true");
  await questionsTab.press("ArrowLeft");
  await expect(storiesTab).toHaveAttribute("aria-selected", "true");
  await page.keyboard.press("Escape");
  await expect(neemPanel).toHaveCount(0);
  await expect(memoriesButton).toBeFocused();

  await memoriesButton.click();
  const reopenedNeemPanel = page.getByRole("dialog", { name: "Neem tree" });
  await expect(reopenedNeemPanel.getByText("Who planted it?")).toBeVisible();
  await reopenedNeemPanel
    .getByRole("button", { name: "Close memories for Neem tree" })
    .click();
  await expect(memoriesButton).toBeFocused();

  await objectPicker.selectOption("bed-1");
  await memoriesButton.click();
  const emptyBed = page.getByRole("dialog", { name: "Charpai 1" });
  await expect(emptyBed.getByText("No stories for this object yet.")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(emptyBed).toHaveCount(0);

  await objectPicker.selectOption("bed-2");
  await page.getByRole("button", { name: "Open memories" }).click();
  const bedPanel = page.getByRole("dialog", { name: "Charpai 2" });
  await expect(
    bedPanel.getByText("first hot roti from the kitchen"),
  ).toBeVisible();
});

test("uses a bottom sheet on mobile", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/room/demo-home");
  await page.getByRole("button", { name: "Try a furnished courtyard" }).click();
  await page.getByRole("button", { name: "Keep changes" }).click();
  await page.getByLabel("Select object").selectOption("bed-2");
  await page.getByRole("button", { name: "Open memories" }).click();

  const panel = page.getByRole("dialog", { name: "Charpai 2" });
  await expect(panel.getByText("first hot roti from the kitchen")).toBeVisible();
  await expect(panel).toHaveCSS("width", "390px");
  await expect(panel).toHaveCSS("border-top-left-radius", "20px");
  const bounds = await panel.boundingBox();
  if (!bounds) throw new Error("Memory panel has no visible bounds.");
  expect(bounds.y).toBeGreaterThan(0);
  expect(bounds.y + bounds.height).toBeCloseTo(844, 0);
});

async function mountMemoryPanel(page: Page, failFirstRead = false, playbackError = "") {
  const entryPoint = resolve("components/memories/MemoryPanel.tsx");
  const bundle = await build({
    stdin: {
      contents: `
        import { createElement, useState } from "react";
        import { createRoot } from "react-dom/client";
        import { MemoryPanel } from ${JSON.stringify(entryPoint)};
        import { KissaError } from ${JSON.stringify(resolve("lib/contracts/rooms.ts"))};
        window.memoryResolvers = {};
        let shouldFail = ${failFirstRead};
        const client = {
          async addStory() {},
          async addQuestion() {},
          async setAudioConsent() {},
          async uploadRecording() {},
          async getPlaybackUrl() {
            throw new KissaError(${JSON.stringify(playbackError)}, "Fixture playback failed");
          },
          async getMemories(_roomId, requestedObjectId) {
            if (shouldFail) {
              shouldFail = false;
              throw new Error("Fixture read failed");
            }
            return new Promise((resolve) => {
              window.memoryResolvers[requestedObjectId] = resolve;
            });
          },
        };
        const deniedClient = {
          async getMemories() {
            throw new KissaError("denied", "Fixture access revoked");
          },
        };
        function Harness() {
          const [objectId, setObjectId] = useState("neem-1");
          const [access, setAccess] = useState("active");
          return createElement("main", null,
            createElement("button", {
              type: "button",
              onClick: () => setObjectId("bed-2"),
            }, "Select bed two"),
            createElement("button", { type: "button", onClick: () => setAccess("denied") }, "Revoke access"),
            createElement("button", { type: "button", onClick: () => setAccess("signed-out") }, "Sign out"),
            access !== "signed-out" && createElement(MemoryPanel, {
              roomId: "demo-home",
              objectId,
              objectLabel: objectId === "neem-1" ? "Neem tree" : "Charpai 2",
              client: access === "denied" ? deniedClient : client,
              onClose: () => undefined,
              onChanged: () => undefined,
            }),
          );
        }
        createRoot(document.getElementById("root")).render(createElement(Harness));
      `,
      loader: "tsx",
      resolveDir: process.cwd(),
      sourcefile: "memory-panel-harness.tsx",
    },
    bundle: true,
    format: "iife",
    platform: "browser",
    write: false,
    plugins: [
      {
        name: "memory-css-modules",
        setup(esbuild) {
          esbuild.onLoad({ filter: /\.module\.css$/ }, () => ({
            contents:
              "export default new Proxy({}, { get: (_target, key) => String(key) });",
            loader: "js",
          }));
        },
      },
    ],
  });

  await page.route("**/memories-panel-test", (route) =>
    route.fulfill({ contentType: "text/html", body: '<div id="root"></div>' }),
  );
  await page.goto("/memories-panel-test");
  await page.addScriptTag({ content: bundle.outputFiles[0].text });
}

for (const code of ["denied", "unauthenticated", "not_found"]) {
  test(`voice playback distinguishes room access loss from a missing recording (${code})`, async ({ page }) => {
    await mountMemoryPanel(page, false, code);
    await page.waitForFunction(() => Boolean((window as MemoryWindow).memoryResolvers?.["neem-1"]));
    await page.evaluate(() => {
      (window as MemoryWindow).memoryResolvers?.["neem-1"]?.({
        stories: [{
          id: "voice-story", roomId: "demo-home", objectId: "neem-1",
          text: "A written story with a voice note", language: "en",
          audioRef: "fixture", createdAt: "2026-12-26T12:00:00.000Z",
        }],
        questions: [], audio: { consent: true },
      });
    });
    const story = page.getByText("A written story with a voice note");
    const play = page.getByRole("button", { name: "Play voice note" });
    await expect(story).toBeVisible();
    await play.click();
    if (code === "not_found") {
      await expect(page.getByRole("alert")).toContainText("Couldn’t play this note");
      await expect(story).toBeVisible();
    } else {
      await expect(page.getByRole("alert")).toHaveText("You no longer have access to these memories.");
      await expect(story).toHaveCount(0);
      await expect(play).toHaveCount(0);
      await expect(page.getByRole("tabpanel")).toBeFocused();
    }
  });
}

test("clears the draft and previously loaded story when room access is revoked", async ({ page }) => {
  await mountMemoryPanel(page);
  await page.waitForFunction(() => Boolean((window as MemoryWindow).memoryResolvers?.["neem-1"]));
  await page.evaluate(() => {
    (window as MemoryWindow).memoryResolvers?.["neem-1"]?.({
      stories: [{
        id: "private-story",
        roomId: "demo-home",
        objectId: "neem-1",
        text: "A story for current room members",
        language: "en",
        audioRef: null,
        createdAt: "2026-12-26T12:00:00.000Z",
      }],
      questions: [],
    });
  });
  await expect(page.getByText("A story for current room members")).toBeVisible();
  await page.getByRole("button", { name: "Add a story" }).click();
  await page.getByLabel("Your story").fill("A draft for the same room");
  await page.getByRole("button", { name: "Revoke access" }).click();
  await expect(page.getByRole("alert")).toHaveText("You no longer have access to these memories.");
  await expect(page.getByText("A story for current room members")).toHaveCount(0);
  await expect(page.getByLabel("Your story")).toHaveCount(0);
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("keeps taps and scrolling off the room canvas while a draft is open", async ({ browser }) => {
  const page = await browser.newPage({ viewport: { width: 390, height: 440 }, hasTouch: true });
  try {
    await page.goto("/room/demo-home");
    await page.getByRole("button", { name: "Try a furnished courtyard" }).tap();
    await page.getByRole("button", { name: "Keep changes" }).tap();
    await page.getByLabel("Select object").selectOption("bed-2");
    const scene = page.locator(".scene-viewport");
    await expect(scene).toBeVisible();
    await scene.evaluate((element) => {
      element.dataset.overlayInput = "0";
      for (const event of ["pointerdown", "wheel"]) {
        element.addEventListener(event, () => { element.dataset.overlayInput = "1"; }, true);
      }
    });
    await page.getByRole("button", { name: "Open memories" }).tap();
    const dialog = page.getByRole("dialog", { name: "Charpai 2" });
    await dialog.getByRole("button", { name: "Add a story" }).tap();
    await dialog.getByLabel("Your story").fill("A draft from bed two.");
    const content = dialog.getByRole("tabpanel");
    const bounds = await content.boundingBox();
    if (!bounds) throw new Error("Memory content is not visible.");
    await content.evaluate((element) => { element.scrollTop = 0; });
    await page.mouse.move(bounds.x + bounds.width - 5, bounds.y + 20);
    await page.mouse.wheel(0, 400);
    await expect.poll(() => content.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);

    page.once("dialog", (confirmation) => confirmation.dismiss());
    await page.touchscreen.tap(15, 30);
    await expect(dialog.getByLabel("Your story")).toHaveValue("A draft from bed two.");
    await expect(scene).toHaveAttribute("data-overlay-input", "0");
  } finally {
    await page.close();
  }
});

test("keeps keyboard focus inside the memories dialog during retry", async ({
  page,
}) => {
  await mountMemoryPanel(page, true);
  const dialog = page.getByRole("dialog", { name: "Neem tree" });
  const content = dialog.getByRole("tabpanel");
  const close = dialog.getByRole("button", { name: "Close memories for Neem tree" });

  await dialog.getByRole("button", { name: "Try again" }).press("Enter");
  await expect(dialog.getByRole("status")).toHaveText("Loading memories…");
  await expect(content).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(close).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(content).toBeFocused();

  await page.evaluate(() => {
    const resolveMemory = (window as MemoryWindow).memoryResolvers?.["neem-1"];
    if (!resolveMemory) throw new Error("The retry did not start.");
    resolveMemory({ stories: [], questions: [] });
  });
  await expect(content.getByText("No stories for this object yet.")).toBeVisible();
  await expect(content).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(content.getByRole("button", { name: "Add a story" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(close).toBeFocused();
});

test("ignores an older read after the mounted panel changes objects", async ({
  page,
}) => {
  await mountMemoryPanel(page);
  await page.waitForFunction(() =>
    Boolean((window as MemoryWindow).memoryResolvers?.["neem-1"]),
  );
  await page.getByRole("button", { name: "Select bed two" }).click();
  await page.waitForFunction(() =>
    Boolean((window as MemoryWindow).memoryResolvers?.["bed-2"]),
  );
  await page.evaluate(() => {
    const resolveMemory = (window as MemoryWindow).memoryResolvers?.["bed-2"];
    if (!resolveMemory) throw new Error("Bed memory read did not start.");
    resolveMemory({
      stories: [{
        id: "bed-story",
        roomId: "demo-home",
        objectId: "bed-2",
        text: "New bed memory",
        language: "en",
        audioRef: null,
        createdAt: "2026-12-25T12:00:00.000Z",
      }],
      questions: [],
    });
  });
  await expect(page.getByText("New bed memory")).toBeVisible();
  await page.evaluate(() => {
    const resolveMemory = (window as MemoryWindow).memoryResolvers?.["neem-1"];
    if (!resolveMemory) throw new Error("Neem memory read did not start.");
    resolveMemory({
      stories: [],
      questions: [{
        id: "neem-question",
        roomId: "demo-home",
        objectId: "neem-1",
        text: "Old neem memory",
        answer: null,
        createdAt: "2026-12-25T12:00:00.000Z",
      }],
    });
    return new Promise<void>((done) => {
      requestAnimationFrame(() => requestAnimationFrame(() => done()));
    });
  });
  const currentPanel = page.getByRole("dialog", { name: "Charpai 2" });
  await expect(currentPanel.getByText("New bed memory")).toBeVisible();
  await expect(currentPanel.getByText("Old neem memory")).toHaveCount(0);
});
