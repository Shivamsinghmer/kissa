import { expect, test, type Page } from "@playwright/test";

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });

test("rejected invitation leaves a signed-out visitor free to sign in", async ({ page }) => {
  await page.goto("/join/expired-token");
  await button(page, "Join as a guest").click();
  await expect(page.locator("main [role=alert]")).toContainText("expired");
  await page.goto("/login");
  await expect(page.getByLabel("Email address")).toBeEditable();
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login$/);
});

test("uncertain redemption keeps the guest identity for recovery", async ({ page }) => {
  await page.goto("/join/practice-11111111-1111-4111-8111-111111111111");
  await page.evaluate(() => {
    const read = Storage.prototype.getItem;
    Storage.prototype.getItem = function (key) {
      if (key.endsWith("practice-11111111-1111-4111-8111-111111111111"))
        throw new Error("Unknown redemption result");
      return read.call(this, key);
    };
  });
  await button(page, "Join as a guest").click();
  await expect(page.locator("main [role=alert]")).toBeVisible();
  expect(await page.evaluate(() => sessionStorage.getItem("kissa:practice:session"))).toBe("guest");
});

test("visitor interface selection keeps a saved speech language", async ({ page }) => {
  await page.goto("/demo");
  await page.evaluate(() => localStorage.setItem("kissa:language", "ta"));
  await page.reload();
  await page.getByLabel("Language", { exact: true }).selectOption("hi");
  await expect(page.locator("main.kissa-studio")).toHaveAttribute("lang", "hi");
  expect(await page.evaluate(() => localStorage.getItem("kissa:language"))).toBe("ta");
});

test("saved interface language is independent of speech and captions", async ({ page }) => {
  await page.goto("/login");
  for (const [ui, speech] of [["hi", "en"], ["en", "hi"]]) {
    await page.evaluate(([ui, speech]) => {
      sessionStorage.setItem("kissa:practice:session", "yes");
      localStorage.setItem("kissa:interface", ui);
      localStorage.setItem("kissa:practice:settings", JSON.stringify({
        displayName: "Test", auto: false,
        preferences: { interface: ui, speech, captions: "mr", prompt: "bn" },
      }));
    }, [ui, speech]);
    await page.goto("/demo");
    await expect(page.getByLabel(ui === "hi" ? "कैप्शन की भाषा" : "Read captions in")).toHaveValue("mr");
    await expect(page.locator("main.kissa-studio")).toHaveAttribute("lang", ui);
    await page.goto("/room/demo-home");
    await expect(page.locator("main")).toHaveAttribute("lang", ui);
  }
});

test("personal drafts follow each bed and narration offers text and next", async ({ page }) => {
  // Hosted Chrome draws the furnished scene on CPU through three editor openings.
  if (process.env.CI) test.setTimeout(90000);
  await page.goto("/demo");
  await button(page, "Examples").click();
  await button(page, "Neem + two charpais").click();
  await button(page, "Preview").click();
  await button(page, "Keep changes").click();
  const picker = page.getByRole("combobox", { name: "Objects", exact: true });
  await button(page, "Voices").click();
  await expect(page.getByText(/No memories yet/)).toBeVisible();
  await expect(page.locator(".world canvas")).toBeVisible();
  await picker.selectOption("bed-1");
  const draft = page.getByLabel("Describe a detail");
  await button(page, "Add a memory").click();
  await draft.fill("First bed");
  await page.locator(".sheet").getByRole("button", { name: "Close", exact: true }).click();
  await picker.selectOption("bed-2");
  await button(page, "Add a memory").click();
  await expect(draft).toHaveValue("");
  await page.keyboard.press("Escape");
  await picker.selectOption("bed-1");
  await button(page, "Add a memory").click();
  await expect(draft).toHaveValue("First bed");
  await button(page, "Save memory").click();
  await page.evaluate(() => Object.defineProperty(window, "speechSynthesis", {
    configurable: true, value: { cancel() {}, speak() {} },
  }));
  await page.getByTitle("Play the room").click();
  await expect(page.locator(".voice-card.compact .original")).toHaveText("First bed");
  await button(page, "Next").click();
  await expect(page.getByTitle("Play the room")).toHaveAttribute("aria-pressed", "false");
});

test("practice stories, failed saves and multilingual replies stay with the confirmed bed", async ({ page }) => {
  test.setTimeout(90000);
  await page.goto("/login");
  await page.getByLabel("Email address").fill("fixture@example.invalid");
  await button(page, "Send code").click();
  await page.getByLabel("Email code").fill("123456");
  await button(page, "Verify code").click();
  await page.getByLabel("Display name").fill("Guest test");
  await button(page, "Continue").click();
  await page.getByRole("link", { name: "Create a place", exact: true }).click();
  await page.getByLabel("Place name").fill("Fictional courtyard");
  await button(page, "Create a place").click();
  await button(page, "Edit house manually").click();
  await button(page, "Try a furnished courtyard").click();
  await button(page, "Keep changes").click();
  await expect(page.getByText("Revision 1", { exact: true })).toBeVisible();
  const open = async (id: string) => {
    await page.getByLabel("Select object").selectOption(id);
    await button(page, "Open memories").click();
  };
  await open("neem-1");
  await expect(page.getByText("No stories for this object yet.")).toBeVisible();
  await page.keyboard.press("Escape");
  await open("bed-2");
  const panel = page.getByRole("dialog");
  await button(page, "Add a story").click();
  await panel.getByLabel("Your story").fill("Cancel me");
  await panel.getByRole("button", {name:"Cancel"}).click();
  await expect(panel.getByText("Cancel me")).toHaveCount(0);
  await button(page, "Add a story").click();
  await panel.getByLabel("Your story").fill("The second bed");
  // Another tab previews a layout without this bed. Its confirmed ID is still valid.
  const preview = async (share: boolean) => page.evaluate((share) => {
    const key = "kissa:floor-plan:v1:" + location.pathname.split("/").pop();
    const history = JSON.parse(localStorage.getItem(key)!);
    if (share) history.pending = {
      id: "other-tab", baseRevision: history.revision,
      objects: history.steps.at(-1).filter((item: { id: string }) => item.id !== "bed-2"),
    };
    else delete history.pending;
    localStorage.setItem(key, JSON.stringify(history));
    window.dispatchEvent(new StorageEvent("storage", { key }));
  }, share);
  await preview(true);
  await expect(page.locator('select[aria-label="Select object"] option[value="bed-2"]')).toHaveCount(0);
  await expect(panel.getByLabel("Your story")).toHaveValue("The second bed");
  await preview(false);
  await expect(page.locator('select[aria-label="Select object"] option[value="bed-2"]')).toHaveCount(1);
  // Simulate an acknowledgement lost after the browser committed the write.
  await page.evaluate(() => {
    const save = Storage.prototype.setItem;
    Storage.prototype.setItem = function(key, value) {
      save.call(this, key, value);
      if (key.startsWith("kissa:memories:")) {
        Storage.prototype.setItem = save;
        throw Error("Lost acknowledgement");
      }
    };
  });
  await button(page, "Save").click();
  await expect(panel.getByLabel("Your story")).toHaveValue("The second bed");
  await button(page, "Retry save").click();
  await expect(panel.getByText("The second bed")).toHaveCount(1);
  await panel.getByRole("tab", { name: /Questions/ }).click();
  for (const [action, label, lang, words] of [
    ["Ask a question", "Your question", "hi", "यह किसकी थी?"],
    ["Answer", "Your answer", "mr", "आजीची"],
    ["Add a reply", "Your answer", "en", "Grandma's"],
  ]) {
    await button(page, action).click();
    await panel.getByLabel(label).fill(words);
    await panel.getByLabel("Language").selectOption(lang);
    await button(page, "Save").click();
    await expect(panel.getByText(words, {exact:true})).toHaveAttribute("lang", lang);
  }
  await page.keyboard.press("Escape");
  await page.reload();
  await button(page, "Edit house manually").click();
  await open("bed-1");
  await expect(panel.getByText("No stories for this object yet.")).toBeVisible();
  await page.keyboard.press("Escape");
  await open("bed-2");
  await expect(panel.getByText("The second bed")).toHaveCount(1);
  await panel.getByRole("tab", { name: /Questions/ }).click();
  await expect(panel.getByText("आजीची")).toBeVisible();
  await expect(panel.getByText("Grandma's")).toBeVisible();
});

test("narration advances when the sample audio ends and stops on Escape", async ({ page }) => {
  // Let the first clip end naturally. Loop the second so only Escape can stop
  // playback, even if software rendering delays the key press.
  await page.addInitScript(() => {
    document.addEventListener("playing", (event) => {
      const audio = event.target;
      if (audio instanceof HTMLAudioElement && audio.getAttribute("src") === "/demo/papa-charpai.wav") {
        audio.loop = true;
      }
    }, true);
  });
  await page.goto("/demo");
  await page.getByRole("button", { name: /Sample courtyard/ }).click();
  const play = page.getByTitle("Play the room");
  await play.click();
  const audio = page.locator(".voice-card.compact audio");
  await expect(audio).toHaveAttribute("src", "/demo/nani-neem.wav");
  await expect(audio).toHaveAttribute("src", "/demo/papa-charpai.wav", { timeout: 20000 });
  await expect(audio).toHaveJSProperty("loop", true);
  await expect(audio).toHaveJSProperty("paused", false);
  const secondClip = await audio.elementHandle();
  // Speak also pauses the tour. Remounting the card here drops the active mic.
  const card = await page.locator(".voice-card").elementHandle();
  await page.keyboard.press("Escape");
  await expect.poll(() => secondClip!.evaluate((element) => (element as HTMLAudioElement).paused)).toBe(true);
  await expect(play).toHaveAttribute("aria-pressed", "false");
  await expect(page.locator(".voice-card.compact")).toHaveCount(0);
  expect(await card!.evaluate((element) => element.isConnected)).toBe(true);
});
