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

async function mountMemoryPanel(page: Page, failFirstRead = false) {
  const entryPoint = resolve("components/memories/MemoryPanel.tsx");
  const bundle = await build({
    stdin: {
      contents: `
        import { createElement, useState } from "react";
        import { createRoot } from "react-dom/client";
        import { MemoryPanel } from ${JSON.stringify(entryPoint)};
        window.memoryResolvers = {};
        let shouldFail = ${failFirstRead};
        const client = {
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
        function Harness() {
          const [objectId, setObjectId] = useState("neem-1");
          return createElement("main", null,
            createElement("button", {
              type: "button",
              onClick: () => setObjectId("bed-2"),
            }, "Select bed two"),
            createElement(MemoryPanel, {
              roomId: "demo-home",
              objectId,
              objectLabel: objectId === "neem-1" ? "Neem tree" : "Charpai 2",
              client,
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

  await page.setContent('<div id="root"></div>');
  await page.addScriptTag({ content: bundle.outputFiles[0].text });
}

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
  await expect(content).toHaveText("No stories for this object yet.");
  await expect(content).toBeFocused();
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
