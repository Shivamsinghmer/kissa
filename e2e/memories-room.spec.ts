import { expect, test, type Page } from "@playwright/test";
import { resolve } from "node:path";
import { build } from "esbuild";
import type { ObjectMemories } from "../lib/memories/types";

type MemoryWindow = Window & {
  memoryResolvers?: Record<string, (result: unknown) => void>;
  simulateRemoteUpdate?: (replaceStory?: boolean) => void;
  failNextMemoryCheck?: () => void;
  lastMemorySignal?: AbortSignal;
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

async function mountMemoryPanel(page: Page, failFirstRead = false, playbackError = "", live = false) {
  const entryPoint = resolve("components/memories/MemoryPanel.tsx");
  const bundle = await build({
    stdin: {
      contents: `
        import { createElement, useState } from "react";
        import { createRoot } from "react-dom/client";
        import { AppProviders, useApp } from ${JSON.stringify(resolve("components/i18n/AppProviders.tsx"))};
        import { MemoryPanel } from ${JSON.stringify(entryPoint)};
        import { KissaError } from ${JSON.stringify(resolve("lib/contracts/rooms.ts"))};
        window.memoryResolvers = {};
        let shouldFail = ${failFirstRead};
        let captionFails = true;
        let revision = 0;
        let replaceStory = false;
        let failRemote = false;
        window.simulateRemoteUpdate = (replace = false) => {
          revision += 1;
          replaceStory = replace;
        };
        window.failNextMemoryCheck = () => { failRemote = true; };
        const client = {
          mode: ${JSON.stringify(live ? "live" : "fixture")},
          async captionMemory(roomId, content, target) {
            if (roomId === "demo-home" && target === "en" && content.source === "hi" && content.text === "नीम किसने लगाया?")
              return { caption: "Who planted the neem?", language: "en" };
            if (roomId !== "demo-home" || target !== "hi")
              throw Error("Caption requested for the wrong room or language.");
            if (content.source === "en" && content.text === "Who planted the neem?")
              return { caption: "नीम किसने लगाया?", language: "hi" };
            if (content.source === "ta" && content.text === "பாட்டி அதை நட்டார்.")
              return { caption: "नानी ने लगाया।", language: "hi" };
            if (content.storyId !== "old-story")
              throw Error("Caption requested for the wrong story.");
            if (captionFails) {
              captionFails = false;
              throw Error("Caption service offline");
            }
            return { caption: "हम नीम के नीचे बैठे।", language: "hi" };
          },
          async addStory() {},
          async addQuestion() {},
          async answerQuestion() {},
          async setAudioConsent() {},
          async uploadRecording() {},
          async getPlaybackUrl() {
            throw new KissaError(${JSON.stringify(playbackError)}, "Fixture playback failed");
          },
          async getMemories(_roomId, requestedObjectId, signal) {
            window.lastMemorySignal = signal;
            if (failRemote) {
              failRemote = false;
              throw Error("Fixture background read failed");
            }
            if (revision) return {
              stories: [{ id: replaceStory ? "new-story" : "old-story",
                roomId: "demo-home", objectId: requestedObjectId,
                text: replaceStory ? "A new memory from another reader" : "We sat under the neem.",
                language: "en", audioRef: null, createdAt: "2026-12-26T12:00:00.000Z" }],
              questions: [{ id: "neem-question", roomId: "demo-home", objectId: requestedObjectId,
                text: "Who planted the neem?", language: "en", createdAt: "2026-12-27T12:00:00.000Z",
                answer: { id: "neem-answer-" + revision, questionId: "neem-question", language: "en",
                  text: revision === 1 ? "Nani planted it." : "Nani planted it before the monsoon.",
                  createdAt: "2026-12-27T12:01:00.000Z" } }],
            };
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
          const { setLang } = useApp();
          const [objectId, setObjectId] = useState("neem-1");
          const [access, setAccess] = useState("active");
          return createElement("main", null,
            createElement("button", { type: "button", onClick: () => setLang("hi") }, "Switch interface to Hindi"),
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
              initialLanguage: "hi",
              onClose: () => undefined,
              onChanged: () => undefined,
            }),
          );
        }
        createRoot(document.getElementById("root")).render(
          createElement(AppProviders, { live: false }, createElement(Harness)),
        );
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

test("the Questions tab stays selected when the first read arrives late", async ({ page }) => {
  await mountMemoryPanel(page, false, "", true);
  await page.waitForFunction(() => Boolean((window as MemoryWindow).memoryResolvers?.["neem-1"]));
  const questions = page.getByRole("tab", { name: /Questions/ });
  await questions.click();
  await page.evaluate(() => (window as MemoryWindow).memoryResolvers?.["neem-1"]?.({ stories: [], questions: [] }));
  await expect(questions).toHaveText("Questions (0)");
  await expect(questions).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("button", { name: "Ask a question" })).toBeVisible();
});

test("uses the reader’s caption preference and keeps the original on failure", async ({ page }) => {
  await page.addInitScript(() => {
    sessionStorage.setItem("kissa:practice:session", "yes");
    localStorage.setItem("kissa:practice:settings", JSON.stringify({
      displayName: "Sample reader",
      auto: true,
      preferences: { interface: "en", speech: "ta", captions: "hi", prompt: "en" },
    }));
  });
  await mountMemoryPanel(page, false, "", true);
  await showOriginalStory(page);

  const original = page.getByText("We sat under the neem.", { exact: true });
  await page.getByRole("button", { name: "Show हिन्दी caption" }).click();
  await expect(page.getByText("Caption unavailable. You can still read the original.")).toBeVisible();
  await expect(original).toBeVisible();
  await page.getByRole("button", { name: "Retry caption" }).click();
  await expect(page.getByText("हम नीम के नीचे बैठे।")).toHaveAttribute("lang", "hi");
  await expect(page.getByText("Caption · हिन्दी")).toBeVisible();
  await expect(original).toBeVisible();
  await page.getByRole("button", { name: "Revoke access" }).click();
  await expect(page.getByText("हम नीम के नीचे बैठे।")).toHaveCount(0);
  await expect(original).toHaveCount(0);
});

test("new drafts default to the interface language and allow a different original language", async ({ page }) => {
  await mountMemoryPanel(page);
  await showOriginalStory(page, [{
    id: "neem-question", roomId: "demo-home", objectId: "neem-1",
    text: "Who planted the neem?", language: "en", answer: null,
    createdAt: "2026-12-26T12:00:00.000Z",
  }]);
  const panel = page.getByRole("dialog");
  await panel.getByRole("button", { name: "Add a story" }).click();
  const language = panel.getByLabel("Language");
  await expect(language).toHaveValue("en");
  await language.selectOption("ta");
  await page.getByRole("button", { name: "Switch interface to Hindi" }).click();
  const hindiLanguage = panel.getByLabel("भाषा");
  await expect(hindiLanguage).toHaveValue("ta");
  await panel.getByRole("button", { name: "रद्द करें", exact: true }).click();

  await panel.getByRole("button", { name: "कहानी जोड़ें" }).click();
  await expect(hindiLanguage).toHaveValue("hi");
  await panel.getByRole("button", { name: "रद्द करें", exact: true }).click();
  await panel.getByRole("tab", { name: /सवाल/ }).click();
  await panel.getByRole("button", { name: "सवाल पूछें" }).click();
  await expect(hindiLanguage).toHaveValue("hi");
  await panel.getByRole("button", { name: "रद्द करें", exact: true }).click();
  await panel.getByRole("button", { name: "जवाब दें", exact: true }).click();
  await expect(hindiLanguage).toHaveValue("hi");
});

test("Hindi controls keep the reader's English caption preference", async ({ page }) => {
  await page.addInitScript(() => {
    sessionStorage.setItem("kissa:practice:session", "yes");
    localStorage.setItem("kissa:interface", "hi");
    localStorage.setItem("kissa:practice:settings", JSON.stringify({
      displayName: "Sample reader", auto: true,
      preferences: { interface: "hi", speech: "ta", captions: "en", prompt: "hi" },
    }));
  });
  await mountMemoryPanel(page, false, "", true);
  await showOriginalStory(page, [{
    id: "question", roomId: "demo-home", objectId: "neem-1",
    text: "नीम किसने लगाया?", language: "hi", answer: null,
    createdAt: "2026-12-26T12:00:00.000Z",
  }]);
  const panel = page.getByRole("dialog");
  await panel.getByRole("tab", { name: /सवाल/ }).click();
  const question = panel.getByRole("article", { name: "नीम किसने लगाया?" });
  await expect(question.getByRole("button", { name: "हिन्दी अनुवाद देखें" })).toHaveCount(0);
  await question.getByRole("button", { name: "English अनुवाद देखें" }).click({ timeout: 5000 });
  await expect(question.getByText("Who planted the neem?")).toHaveAttribute("lang", "en");
  await expect(question.getByRole("heading")).toHaveAttribute("lang", "hi");
});

test("switching to Hindi offers both distinct caption languages on a Tamil reply", async ({ page }) => {
  await mountMemoryPanel(page, false, "", true);
  await showOriginalStory(page, [{
    id: "neem-question", roomId: "demo-home", objectId: "neem-1",
    text: "Who planted the neem?", language: "en", createdAt: "2026-12-26T12:00:00.000Z",
    answer: {
      id: "neem-answer", questionId: "neem-question", text: "பாட்டி அதை நட்டார்.",
      language: "ta", createdAt: "2026-12-26T12:01:00.000Z",
    },
  }]);
  const panel = page.getByRole("dialog");
  await expect(panel.getByRole("button", { name: "Show हिन्दी caption" })).toHaveCount(0);
  await page.getByRole("button", { name: "Switch interface to Hindi" }).click();
  const showHindi = "हिन्दी अनुवाद देखें";
  await expect(panel.getByRole("button", { name: showHindi })).toBeVisible();
  await expect(panel.getByText("हम नीम के नीचे बैठे।")).toHaveCount(0);

  await panel.getByRole("tab", { name: /सवाल/ }).click();
  const question = panel.getByRole("article", { name: "Who planted the neem?" });
  const reply = question.getByText("பாட்டி அதை நட்டார்.", { exact: true }).locator("..");
  await expect(reply.getByRole("button", { name: "English अनुवाद देखें" })).toBeVisible();
  await question.getByRole("button", { name: showHindi }).first().click();
  await expect(question.getByText("नीम किसने लगाया?")).toHaveAttribute("lang", "hi");
  await expect(reply.getByText("नानी ने लगाया।")).toHaveCount(0);
  await reply.getByRole("button", { name: showHindi }).click();
  await expect(reply.getByText("नानी ने लगाया।")).toHaveAttribute("lang", "hi");
  await expect(question.getByRole("heading", { name: "Who planted the neem?" })).toHaveAttribute("lang", "en");
  await expect(reply.getByText("பாட்டி அதை நட்டார்.", { exact: true })).toHaveAttribute("lang", "ta");
});

test("automatically announces another reader’s reply and marks it as new", async ({ page }) => {
  await page.clock.install();
  await mountMemoryPanel(page, false, "", true);
  await showOriginalStory(page, [{
    id: "neem-question", roomId: "demo-home", objectId: "neem-1",
    text: "Who planted the neem?", language: "en", answer: null,
    createdAt: "2026-12-27T12:00:00.000Z",
  }]);
  const panel = page.getByRole("dialog");
  const questionsTab = panel.getByRole("tab", { name: /Questions/ });
  await questionsTab.click();
  await expect(panel.getByText("Who planted the neem?")).toBeVisible();
  await page.evaluate(() => (window as MemoryWindow).simulateRemoteUpdate?.());
  await page.clock.runFor(5000);
  const reply = panel.getByText("Nani planted it.", { exact: true });
  await expect(reply).toBeVisible();
  await expect(reply.locator("..").getByText("New", { exact: true })).toBeVisible();
  await expect(panel.getByRole("status")).toHaveText("New reply on Neem tree.");
  await expect(panel.getByRole("button", { name: "Refresh memories" })).toHaveCount(0);
  await expect(questionsTab).toHaveAttribute("aria-selected", "true");
  await expect(questionsTab).toBeFocused();
  await page.clock.runFor(5000);
  await expect(reply.locator("..").getByText("New", { exact: true })).toBeVisible();
});

test("a stalled background read times out, resumes polling and ignores a late response", async ({ page }) => {
  await page.clock.install();
  await mountMemoryPanel(page, false, "", true);
  await showOriginalStory(page);
  const panel = page.getByRole("dialog");
  // With no simulated update yet, the fixture deliberately leaves this read pending.
  await page.clock.runFor(5_000);
  await page.evaluate(() => (window as MemoryWindow).simulateRemoteUpdate?.(true));
  await page.clock.runFor(12_000);
  await expect(panel.getByRole("status")).toHaveText("Couldn’t check for new memories.");
  expect(await page.evaluate(() => (window as MemoryWindow).lastMemorySignal?.aborted)).toBe(true);
  await expect(panel.getByText("We sat under the neem.")).toBeVisible();
  await page.clock.runFor(5_000);
  const fresh = panel.getByText("A new memory from another reader");
  await expect(fresh).toBeVisible();
  await page.evaluate(() => (window as MemoryWindow).memoryResolvers?.["neem-1"]?.({ stories: [], questions: [] }));
  await page.clock.runFor(100);
  await expect(fresh).toBeVisible();
});

test("offers Try again after a background check fails without hiding the current story", async ({ page }) => {
  await mountMemoryPanel(page, false, "", true);
  await showOriginalStory(page);
  const panel = page.getByRole("dialog");
  await page.evaluate(() => {
    (window as MemoryWindow).simulateRemoteUpdate?.(true);
    (window as MemoryWindow).failNextMemoryCheck?.();
    window.dispatchEvent(new Event("focus"));
  });
  await expect(panel.getByRole("status")).toHaveText("Couldn’t check for new memories.");
  await expect(panel.getByText("We sat under the neem.")).toBeVisible();
  await panel.getByRole("button", { name: "Try again" }).click();
  const story = panel.getByRole("article", { name: "A family story" });
  await expect(story.getByText("A new memory from another reader")).toBeVisible();
  await expect(story.getByText("New", { exact: true })).toBeVisible();
  await expect(panel.getByRole("button", { name: "Try again" })).toHaveCount(0);
});

test("reconnecting cancels a stuck read and checks for updates immediately", async ({ page }) => {
  await page.clock.install();
  await mountMemoryPanel(page, false, "", true);
  await showOriginalStory(page);
  await page.clock.runFor(5_000);
  const aborted = await page.evaluate(() => {
    const signal = (window as MemoryWindow).lastMemorySignal;
    window.dispatchEvent(new Event("offline"));
    (window as MemoryWindow).simulateRemoteUpdate?.(true);
    window.dispatchEvent(new Event("online"));
    return signal?.aborted;
  });
  expect(aborted).toBe(true);
  await expect(page.getByText("A new memory from another reader")).toBeVisible();
});

test("holds automatic updates while a reader is drafting and applies them after cancel", async ({ page }) => {
  await mountMemoryPanel(page, false, "", true);
  await showOriginalStory(page);
  await page.getByRole("button", { name: "Add a story" }).click();
  await page.getByLabel("Your story").fill("My unsaved draft");
  await page.evaluate(() => {
    (window as MemoryWindow).simulateRemoteUpdate?.(true);
    window.dispatchEvent(new Event("focus"));
  });
  await expect(page.getByText(/Finish or cancel your draft to see the latest memories/)).toBeVisible();
  await expect(page.getByLabel("Your story")).toHaveValue("My unsaved draft");
  await expect(page.getByRole("button", { name: "Refresh memories" })).toHaveCount(0);
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(page.getByText("A new memory from another reader")).toBeVisible();
  await expect(page.getByText("We sat under the neem.")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Refresh memories" })).toHaveCount(0);
});

test("uses Hindi panel controls without changing the original question", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("kissa:interface", "hi"));
  await page.goto("/room/demo-home");
  await page.getByRole("button", { name: /सजा हुआ आँगन/ }).click();
  await page.getByRole("button", { name: "बदलाव रखें" }).click();
  await page.getByLabel("वस्तु चुनें").selectOption("neem-1");
  await page.getByRole("button", { name: "यादें पढ़ें" }).click();
  const panel = page.getByRole("dialog");
  await expect(panel).toHaveAttribute("lang", "hi");
  await expect(panel.getByRole("tab", { name: /सवाल/ })).toHaveAttribute("aria-selected", "true");
  await expect(panel.getByRole("button", { name: "सवाल पूछें" })).toBeVisible();
  await expect(panel.getByText("Who planted it?", { exact: true })).toBeVisible();
  await expect(panel.getByText("Caption · हिन्दी")).toHaveCount(0);
});

async function showOriginalStory(page: Page, questions: ObjectMemories["questions"] = []) {
  await page.waitForFunction(() => Boolean((window as MemoryWindow).memoryResolvers?.["neem-1"]));
  await page.evaluate((questions) => {
    (window as MemoryWindow).memoryResolvers?.["neem-1"]?.({
      stories: [{
        id: "old-story", roomId: "demo-home", objectId: "neem-1",
        text: "We sat under the neem.", language: "en", audioRef: null,
        createdAt: "2026-12-26T12:00:00.000Z",
      }],
      questions,
    });
  }, questions);
  await expect(page.getByText("We sat under the neem.", { exact: true })).toBeVisible();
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
