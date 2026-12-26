import { test, expect, type Page } from "@playwright/test";
test.describe.configure({ timeout: process.env.CI ? 150000 : 80000 });
const button = (p: Page, name: string) =>
  p.getByRole("button", { name, exact: true });
const link = (p: Page, name: string) =>
  p.getByRole("link", { name, exact: true });
async function login(p: Page) {
  await p.goto("/login?next=https://example.invalid");
  await p.getByLabel("Email address").fill("practice@example.invalid");
  await button(p, "Send code").click();
  await expect(p.getByText(/Practice code/)).toBeVisible();
  await expect(p.getByRole("button", { name: /Resend code/ })).toBeDisabled();
  await p.getByLabel("Email code").fill("000000");
  await button(p, "Verify code").click();
  await expect(p.locator("main").getByRole("alert")).toContainText("invalid");
  await p.getByLabel("Email code").fill("123456");
  await button(p, "Verify code").click();
  await expect(p).toHaveURL(/\/onboarding$/);
  await p.getByLabel("Display name").fill("Riya");
  await p.getByRole("combobox", { name: "Caption language" }).click();
  await p.locator("[role=option][data-lang=ur]").click();
  await expect(p.getByLabel("Speaking language")).toHaveAttribute(
    "value",
    "hi",
  );
  await button(p, "Continue").click();
  await expect(p.getByRole("heading", { name: "My places" })).toBeVisible();
}
for (const width of [390, 1280])
  test(
    "entry and single-use practice invitation " + width,
    async ({ page: p }) => {
      await p.setViewportSize({ width, height: 820 });
      const errors: string[] = [];
      p.on("pageerror", (e) => errors.push(e.message));
      await p.goto("/");
      await expect(p.getByRole("heading", { level: 1 })).toContainText(
        "Rooms you remember",
      );
      await link(p, "Try a courtyard").click();
      await expect(p).toHaveURL(/\/demo$/);
      await expect(p.getByRole("button", { name: "Sample courtyard" })).toBeVisible();
      await login(p);
      await expect(p.getByText("Where would you like to begin?")).toBeVisible();
      await link(p, "Create a place").click();
      const title = p.getByLabel("Place name");
      await title.fill("  ");
      await expect(button(p, "Create a place")).toBeDisabled();
      await title.fill("  Summer house  ");
      await expect(p.locator("aside bdi")).toHaveText("Summer house");
      await button(p, "Create a place").click();
      await expect(p).toHaveURL(/\/room\/practice-/);
      const destination = p.url();
      await p.getByLabel("Add to room").selectOption("back");
      await button(p, "Keep changes").click();
      const trigger = button(p, "Invite");
      await trigger.click();
      await expect(p.getByRole("dialog").locator("input")).toHaveCount(0);
      await button(p, "Create invitation").click();
      const revoked = await p.getByRole("dialog").locator("input").inputValue();
      await p.evaluate(() => Object.defineProperty(navigator, "clipboard", {
        configurable: true,
        value: { writeText: () => new Promise<void>((resolve) =>
          window.addEventListener("finish-copy", () => resolve(), { once: true }),
        ) },
      }));
      await button(p, "Copy link").click();
      await expect(button(p, "Revoke link")).toBeDisabled();
      await p.evaluate(() => window.dispatchEvent(new Event("finish-copy")));
      await button(p, "Revoke link").click();
      await expect(p.getByRole("dialog").getByRole("status")).toContainText("revoked");
      await expect(p.getByRole("dialog").locator("input")).toHaveCount(0);
      const visitor = await p.context().newPage();
      await visitor.goto(revoked);
      await button(visitor, "Join as a guest").click();
      await expect(visitor.locator("main").getByRole("alert")).toContainText("revoked");
      await visitor.close();
      await p.keyboard.press("Escape");
      await expect(trigger).toBeFocused();
      await trigger.click();
      await p.mouse.click(5, 5);
      await expect(trigger).toBeFocused();
      await trigger.click();
      await button(p, "Create invitation").click();
      const invitation = await p
        .getByRole("dialog")
        .locator("input")
        .inputValue();
      await p.evaluate(() =>
        Object.defineProperty(navigator, "clipboard", {
          value: {
            writeText: async () => {
              throw Error("denied");
            },
          },
        }),
      );
      await button(p, "Copy link").click();
      await expect(p.getByRole("dialog").getByRole("status")).toContainText(
        "manually",
      );
      await button(p, "Close").click();
      await button(p, "My places").click();
      await expect(p.getByText("Summer house", { exact: true })).toBeVisible();
      await link(p, "Create a place").click();
      await title.fill("Summer house II");
      await button(p, "Create a place").click();
      await expect(p.getByText("Revision 0")).toBeVisible();
      await button(p, "My places").click();
      await expect(
        p.getByText("Summer house II", { exact: true }),
      ).toBeVisible();
      const saved = p
        .getByRole("listitem")
        .filter({ hasText: "Summer house II" });
      const share = saved.getByRole("button", { name: "Invite" });
      await share.click();
      await expect(p.getByRole("dialog")).toBeVisible();
      await expect(p.getByRole("dialog").locator("input")).toHaveCount(0);
      await p.keyboard.press("Escape");
      await expect(share).toBeFocused();
      await p.screenshot({ path: "private/dashboard-" + width + ".jpg" });
      await saved.getByRole("link").click();
      await expect(p.getByText("Revision 0")).toBeVisible();
      await button(p, "My places").click();
      const guest = await p.context().newPage();
      await guest.goto(invitation);
      await guest.reload();
      await button(guest, "Join as a guest").click();
      await expect(guest).toHaveURL(destination);
      await expect(guest.getByText("Revision 1")).toBeVisible();
      await expect(button(guest, "Invite")).toHaveCount(0);
      await button(guest, "My places").click();
      await expect(
        guest.getByText("Summer house", { exact: true }),
      ).toBeVisible();
      await expect(
        guest.getByText("Summer house II", { exact: true }),
      ).toHaveCount(0);
      await expect(link(guest, "Create a place")).toHaveCount(0);
      await expect(button(guest, "Invite")).toHaveCount(0);
      await guest.goto("/create");
      await expect(guest).toHaveURL(/\/dashboard$/);
      await expect(guest.getByLabel("Place name")).toHaveCount(0);
      await guest.goto("/login");
      await expect(guest).toHaveURL(/\/dashboard$/);
      await guest.goto(invitation);
      await button(guest, "Join this place").click();
      await expect(guest.locator("main").getByRole("alert")).toContainText(
        "already been used",
      );
      await guest.goto("/settings");
      await button(guest, "Sign out").click();
      await expect(guest).toHaveURL(/\/(login)?$/);
      await guest.goto(destination);
      await expect(guest.getByText("Access is no longer available.")).toBeVisible();
      await expect(guest.getByText("Summer house", { exact: true })).toHaveCount(0);
      await p.goto("/demo");
      await expect(p.getByLabel("Read captions in")).toHaveValue("ur");
      await p.goto("/dashboard");
      await link(p, "Settings").click();
      await expect(p.getByLabel("Caption language")).toHaveAttribute(
        "value",
        "ur",
      );
      await button(p, "Sign out").click();
      await p.goto("/dashboard");
      await expect(p).toHaveURL(/\/login$/);
      expect(errors).toEqual([]);
    },
  );
test("invalid, expired and denied links require an explicit click", async ({
  page: p,
}) => {
  for (const [token, reason] of [
    ["nope", "invalid"],
    ["expired-token", "expired"],
    ["denied-token", "no longer"],
  ]) {
    await p.goto("/join/" + token);
    await expect(p.locator("main").getByRole("alert")).toHaveCount(0);
    await p.getByRole("button", { name: /Join/ }).click();
    await expect(p.locator("main").getByRole("alert")).toContainText(reason);
  }
});
test("dashboard removes a lost membership and its open invitation on focus", async ({ page }) => {
  await login(page);
  await page.evaluate(() => {
    localStorage.setItem("kissa:practice:rooms", JSON.stringify([{
      id: "practice-00000000-0000-0000-0000-000000000123",
      title: "Fictional courtyard", role: "host", revision: 0,
      updatedAt: new Date().toISOString(),
    }]));
  });
  await page.reload();
  await button(page, "Invite").click();
  await button(page, "Create invitation").click();
  await expect(page.getByRole("dialog").locator("input")).toBeVisible();
  const original = await page.getByRole("dialog").locator("input").inputValue();
  await page.evaluate(() => {
    const rooms = localStorage.getItem("kissa:practice:rooms");
    localStorage.setItem("kissa:practice:rooms", "{");
    window.dispatchEvent(new Event("focus"));
    window.addEventListener("reconnect", () => {
      localStorage.setItem("kissa:practice:rooms", rooms!);
      window.dispatchEvent(new Event("focus"));
    }, { once: true });
  });
  await expect(page.locator("main [role=alert]")).toHaveCount(1);
  await page.evaluate(() => window.dispatchEvent(new Event("reconnect")));
  await expect(page.locator("main [role=alert]")).toHaveCount(0);
  await expect(page.getByRole("dialog").locator("input")).toHaveValue(original);
  await page.evaluate(() => {
    localStorage.removeItem("kissa:practice:rooms");
    window.dispatchEvent(new Event("focus"));
  });
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByText("Fictional courtyard")).toHaveCount(0);
  await expect(page.getByText("Where would you like to begin?")).toBeVisible();
});
test("returning host restores preferences after reload and a fresh sign-in", async ({ page }) => {
  await login(page);
  await link(page, "Settings").click();
  await page.getByRole("combobox", { name: "Read prompts in" }).click();
  await page.locator("[role=option][data-lang=bn]").click();
  await page.getByRole("checkbox").uncheck();
  await button(page, "Save changes").click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await page.reload();
  await link(page, "Settings").click();
  await expect(page.getByLabel("Display name")).toHaveValue("Riya");
  await button(page, "Sign out").click();
  await page.goto("/settings");
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByLabel("Display name")).toHaveCount(0);
  await page.getByLabel("Email address").fill("practice@example.invalid");
  await button(page, "Send code").click();
  await page.getByLabel("Email code").fill("123456");
  await button(page, "Verify code").click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await link(page, "Settings").click();
  await expect(page.getByLabel("Read prompts in")).toHaveAttribute("value", "bn");
  await expect(page.getByLabel("Caption language")).toHaveAttribute("value", "ur");
  await expect(page.getByRole("checkbox")).not.toBeChecked();
});
test("RTL and long labels fit at narrow widths", async ({ page: p }) => {
  await p.setViewportSize({ width: 320, height: 640 });
  await p.emulateMedia({ reducedMotion: "reduce" });
  await p.goto("/");
  for (const lang of ["hi", "ta", "ur"]) {
    await p.locator("header [role=combobox]").click();
    await p.locator('[role=option][data-lang="' + lang + '"]').click();
    await expect(p.locator("main")).toHaveAttribute(
      "dir",
      lang === "ur" ? "rtl" : "ltr",
    );
    expect(
      await p.evaluate(() => document.body.scrollWidth <= innerWidth),
    ).toBe(true);
  }
});

test("mobile chapter menu, house tour, captions and demo voices", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const menu = button(page, "Menu");
  await menu.click();
  await expect(page.locator("#chapters")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(menu).toBeFocused();
  await menu.click();
  await page
    .locator("#chapters")
    .getByRole("link", { name: "How it works" })
    .click();
  await expect(page).toHaveURL(/#build$/);
  await expect(page.locator("#chapters")).toBeHidden();
  await button(page, "Upstairs").click();
  await expect(page.getByRole("img", { name: "Upstairs" })).toHaveAttribute(
    "data-selected",
    "true",
  );
  await button(page, "Floor plan").click();
  await expect(button(page, "Floor plan")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page.locator("#listen").scrollIntoViewIfNeeded();
  await expect(page.locator("canvas")).toHaveCount(0);
  const gallery = page.locator("#listen");
  await expect(gallery.locator("img[data-selected=true]")).toHaveAttribute(
    "src",
    "/story/neem.webp",
  );
  await button(page, "Next story").click();
  await expect(page.locator("#listen")).toContainText("Papa");
  await expect(page.locator("audio")).toHaveAttribute(
    "src",
    "/demo/papa-charpai.wav",
  );
  await page.locator("#languages [role=combobox]").click();
  await page.locator("[role=option][data-lang=hi]").click();
  await expect(page.locator("blockquote")).toContainText("चारपाई");
  await expect(page.locator("main")).toHaveAttribute("lang", "en");
  await page.locator("#languages [role=combobox]").click();
  await page.locator("[role=option][data-lang=ta]").click();
  await expect(page.locator("blockquote")).toHaveAttribute("lang", "ta");
  for (const [label, asset, clip] of [
    ["The radio", "radio", "chacha-radio"],
    ["The courtyard", "courtyard", "ma-aangan"],
    ["The neem tree", "neem", "nani-neem"],
  ]) {
    await button(page, label).click();
    await expect(gallery.locator("img[data-selected=true]")).toHaveAttribute(
      "src",
      "/story/" + asset + ".webp",
    );
    await expect(page.locator("audio")).toHaveAttribute(
      "src",
      "/demo/" + clip + ".wav",
    );
  }
  await expect(page.locator("canvas")).toHaveCount(0);
  await page.locator("summary").first().click();
  await expect(page.locator("details[open] p")).toBeVisible();
  await button(page, "City").click();
  await expect(page.locator("footer img[data-selected=true]")).toHaveAttribute(
    "src",
    "/story/city.webp",
  );
  await button(page, "Village").click();
  await expect(page.locator("footer img[data-selected=true]")).toHaveAttribute(
    "src",
    "/story/street.webp",
  );
  await link(page, "Back to top").click();
  await expect(page).toHaveURL(/#start$/);
});

test("courtyard motion tracks scrolling and honors reduced motion", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/");
  const image = page.locator("#start img").first();
  await image.evaluate((el: HTMLImageElement) => el.decode());
  const transform = () =>
    page
      .locator("#start h1")
      .evaluate((el) => getComputedStyle(el.parentElement!).transform);
  await expect(image).toHaveCSS("transform", "none");
  const initial = await transform();
  await page.evaluate(() => window.scrollTo({ top: 360, behavior: "instant" }));
  if (await page.evaluate(() => CSS.supports("animation-timeline:view()"))) {
    await expect.poll(transform).not.toBe(initial);
  }
  await expect(image).toHaveCSS("transform", "none");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect.poll(transform).toBe("none");
  await expect(page.locator("#build h2")).toBeVisible();
});

test("one screen per chapter, with room for expanded answers", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.evaluate(() => document.fonts.ready);
  const chapters = page.locator("main > section, main > footer");
  await expect(chapters).toHaveCount(7);
  for (const [width, height] of [
    [1903, 887],
    [1280, 720],
    [844, 390],
    [390, 844],
    [320, 640],
  ]) {
    await page.setViewportSize({ width, height });
    const hero = page.locator("#start img").first();
    await expect(hero).toHaveCSS(
      "object-fit",
      width / height > 1672 / 941 ? "cover" : "contain",
    );
    await expect
      .poll(() => hero.boundingBox())
      .toEqual({ x: 0, y: 0, width, height });
    await expect
      .poll(() =>
        chapters.evaluateAll((els) =>
          els.map((el) => Math.round(el.getBoundingClientRect().height)),
        ),
      )
      .toEqual(Array(7).fill(height));
  }
  await page.setViewportSize({ width: 320, height: 640 });
  for (const question of await page.locator("summary").all())
    await question.click();
  const faq = page.locator("#questions");
  expect(
    await faq.evaluate((el) => el.getBoundingClientRect().height),
  ).toBeGreaterThan(640);
  await expect(faq.locator("details[open]")).toHaveCount(5);
  await expect(page.locator("footer")).toBeVisible();
});

test("Start a place keeps the landing visible until the sign-in form is ready", async ({
  page,
}) => {
  let release!: () => void;
  const delay = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("**/login*", async (route) => {
    await delay;
    await route.continue();
  });
  const pending = page.waitForRequest("**/login*");
  await page.goto("/", { waitUntil: "domcontentloaded" });
  const start = page
    .locator("#start")
    .getByRole("link", { name: "Start a place" });
  await page.evaluate(() => {
    const observer = new MutationObserver(() => {
      if (
        document
          .querySelector('[role="status"]')
          ?.textContent?.includes("Opening your place")
      )
        document.documentElement.dataset.roomFlash = "yes";
    });
    observer.observe(document.body, { childList: true, subtree: true });
  });
  try {
    await start.click({ noWaitAfter: true });
    await pending;
    await expect(start).toBeVisible();
  } finally {
    release();
  }
  await expect(page.getByLabel("Email address")).toBeVisible();
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.locator("html")).not.toHaveAttribute(
    "data-room-flash",
    "yes",
  );
});

test("caption picker supports keyboard selection and dismissal on a phone", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const picker = page.locator("#languages [role=combobox]");
  await picker.click();
  const list = page.getByRole("listbox");
  await expect(list.getByRole("option")).toHaveCount(23);
  const bounds = await list.boundingBox();
  expect(bounds!.x).toBeGreaterThanOrEqual(0);
  expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(320);
  expect(bounds!.y).toBeGreaterThanOrEqual(0);
  expect(bounds!.y + bounds!.height).toBeLessThanOrEqual(640);
  await picker.press("End");
  await expect(list.locator("[data-lang=ur]")).toBeInViewport();
  await picker.press("Escape");
  await expect(picker).toBeFocused();
  await expect(picker).toHaveAttribute("value", "en");
  await picker.press("ArrowDown");
  await picker.press("Enter");
  await expect(picker).toHaveAttribute("value", "hi");
  await page.keyboard.type("tam");
  await picker.press("Enter");
  await expect(page.locator("blockquote")).toHaveAttribute("lang", "ta");
  await expect(page.locator("main")).toHaveAttribute("lang", "en");
  await picker.click();
  await page.mouse.click(2, 2);
  await expect(list).toHaveCount(0);
});

test("illustrated sign-in and onboarding fit narrow screens and preserve input", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/login");
  const main = page.locator("main");
  const art = main.locator('img[src="/story/summer.webp"]');
  const email = page.getByLabel("Email address");
  await expect(art).toBeVisible();
  await expect(art).toHaveCSS("animation-name", "none");
  const address = "fictional.family.member@example.invalid";
  await email.fill(address);
  await button(page, "Send code").click();
  await expect(page.getByLabel("Email code")).toBeFocused();
  await expect(main).toContainText(address);
  await button(page, "Change email").click();
  await expect(email).toBeFocused();
  await expect(email).toHaveValue(address);
  await main.getByRole("combobox").click();
  await page.locator("[role=option][data-lang=ur]").click();
  await expect(main).toHaveAttribute("dir", "rtl");
  expect(await page.evaluate(() => document.body.scrollWidth)).toBe(320);
  await main.getByRole("combobox").click();
  await page.locator("[role=option][data-lang=en]").click();
  await expect(email).toHaveValue(address);
  await button(page, "Send code").click();
  await page.getByLabel("Email code").fill("123456");
  await button(page, "Verify code").click();
  await expect(page).toHaveURL(/\/onboarding$/);
  await expect(art).toBeVisible();
  await expect(main.getByRole("combobox")).toHaveCount(4);
  await expect(button(page, "Continue")).toBeDisabled();
  for (const [width, height] of [
    [320, 640],
    [390, 844],
    [1366, 768],
  ]) {
    await page.setViewportSize({ width, height });
    await expect
      .poll(() => page.evaluate(() => document.body.scrollWidth))
      .toBe(width);
    if (width > 320) await expect(button(page, "Continue")).toBeInViewport();
  }
  await page.getByLabel("Display name").fill("Riya");
  await expect(button(page, "Continue")).toBeEnabled();
  await button(page, "Sign out").click();
  await expect(
    page.getByRole("link", { name: "Try a courtyard", exact: true }),
  ).toBeVisible();
});

test("settings save, cancel and keyboard speech toggle work on a small screen", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await login(page);
  const name = page.getByLabel("Display name");
  const speech = page.getByRole("checkbox", {
    name: "Detect speech automatically",
  });
  await link(page, "Settings").click();
  await expect(name).toHaveValue("Riya");
  await name.fill("Mira");
  await speech.press("Space");
  await expect(speech).not.toBeChecked();
  await button(page, "Save changes").click();
  await link(page, "Settings").click();
  await expect(name).toHaveValue("Mira");
  await expect(speech).not.toBeChecked();
  await name.fill("Discard me");
  await speech.check();
  await link(page, "Cancel").click();
  await link(page, "Settings").click();
  await expect(name).toHaveValue("Mira");
  await expect(speech).not.toBeChecked();
  await link(page, "Cancel").click();
  await link(page, "Create a place").click();
  await page.getByLabel("Place name").fill("a".repeat(120));
  expect(await page.evaluate(() => document.body.scrollWidth)).toBe(320);
  await link(page, "My places").click();
  await expect(page.getByText("Where would you like to begin?")).toBeVisible();
  await expect(page.getByRole("listitem")).toHaveCount(0);
});

test("memories advance silently every five seconds and can be paused", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  const gallery = page.locator("#listen");
  const current = gallery.locator("img[data-selected=true]");
  const auto = button(page, "Auto-advance memories");
  const card = gallery.locator("[aria-atomic=true]");
  await expect(auto).toHaveAttribute("aria-pressed", "true");
  await expect(card).toHaveAttribute("aria-live", "polite");
  await gallery.evaluate((el) =>
    el.scrollIntoView({ block: "center", behavior: "instant" }),
  );
  // Wait out the chapter reveal. Clicking a moving control can make Chrome
  // scroll it to the viewport edge, correctly suspending an offscreen gallery.
  await expect(gallery).not.toHaveAttribute("data-waiting", "");
  await gallery.evaluate(async (el) => {
    await Promise.all(el.getAnimations({ subtree: true })
      .filter((animation) => animation instanceof CSSTransition)
      .map((animation) => animation.finished.catch(() => undefined)));
    el.scrollIntoView({ block: "center", behavior: "instant" });
  });
  await expect(gallery).toBeInViewport({ ratio: 0.95 });
  await expect(card).toHaveAttribute("aria-live", "off");
  await auto.click();
  await expect(auto).toHaveAttribute("aria-pressed", "false");
  // Use real time throughout. Chrome's media clock keeps running independently
  // of Playwright's mock timers and the intersection observer.
  await page.waitForTimeout(5300);
  await expect(current).toHaveAttribute("src", "/story/neem.webp");
  await auto.click();
  await expect(auto).toHaveAttribute("aria-pressed", "true");
  await expect(gallery).toBeInViewport({ ratio: 0.95 });
  await expect(card).toHaveAttribute("aria-live", "off");
  const started = Date.now();
  for (const [picture, speaker] of [
    ["charpai", "Papa"],
    ["radio", "Chacha"],
    ["courtyard", "Ma"],
    ["neem", "Nani"],
  ]) {
    await expect(current).toHaveAttribute(
      "src",
      "/story/" + picture + ".webp",
      { timeout: 8500 },
    );
    await expect(gallery.locator("small")).toContainText(speaker);
    await expect(page.locator("audio")).not.toHaveAttribute("src", /.+/);
  }
  expect(Date.now() - started).toBeGreaterThanOrEqual(19500);
  await page.locator("audio").evaluate((a: HTMLAudioElement) => {
    a.defaultPlaybackRate = 0.25;
  });
  await button(page, "Listen").click();
  const pause = gallery.getByRole("button", { name: "Pause", exact: true });
  await expect(pause).toBeVisible();
  await page.waitForTimeout(5300);
  await expect(current).toHaveAttribute("src", "/story/neem.webp");
  await pause.click();
  await expect(current).toHaveAttribute("src", "/story/charpai.webp", {
    timeout: 8500,
  });
  await button(page, "Listen").click();
  await expect(page.locator("audio")).toHaveAttribute(
    "src",
    "/demo/papa-charpai.wav",
  );
});
