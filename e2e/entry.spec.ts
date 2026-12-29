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
  await p.getByRole("button", { name: /Your languages/ }).click();
  await p.getByRole("combobox", { name: "Caption language" }).click();
  await p.locator("[role=option][data-lang=ur]").click();
  await expect(p.getByLabel("Speaking language")).toHaveAttribute(
    "value",
    "en",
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
      await button(p, "Edit house manually").click();
      await p.getByLabel("Add to room").selectOption("back");
      await button(p, "Keep changes").click();
      const trigger = button(p, "Invite");
      await trigger.click();
      await expect(p.getByRole("dialog").locator("input")).toHaveCount(0);
      await button(p, "Create invitation").click();
      await expect(p.getByRole("dialog").getByRole("textbox")).toBeFocused();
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
      await expect(button(p, "Create invitation")).toBeFocused();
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
      await button(p, "Edit house manually").click();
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
      await button(p, "Edit house manually").click();
      await expect(p.getByText("Revision 0")).toBeVisible();
      await button(p, "My places").click();
      const guest = await p.context().newPage();
      await guest.goto(invitation);
      await guest.reload();
      await button(guest, "Join as a guest").click();
      await expect(guest).toHaveURL(destination);
      await button(guest, "Edit house manually").click();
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
  await expect(page.getByRole("dialog")).toHaveAccessibleDescription("Fictional courtyard");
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
  await expect(page.getByRole("dialog")).toHaveAccessibleDescription("Fictional courtyard");
  await page.evaluate(() => {
    localStorage.removeItem("kissa:practice:rooms");
    window.dispatchEvent(new Event("focus"));
  });
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByText("Fictional courtyard")).toHaveCount(0);
  await expect(page.getByText("Where would you like to begin?")).toBeVisible();
});
test("dashboard checks host rights on resume and membership on reconnect", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 820 });
  await login(page);
  const room = {
    id: "practice-00000000-0000-0000-0000-000000000456",
    title: "Practice terrace", role: "host", revision: 0,
    updatedAt: new Date().toISOString(),
  };
  await page.evaluate((room) => {
    localStorage.setItem("kissa:practice:rooms", JSON.stringify([room]));
  }, room);
  await page.reload();
  await button(page, "Invite").click();
  await button(page, "Create invitation").click();
  await expect(page.getByRole("dialog").locator("input")).toBeVisible();
  await page.evaluate((room) => {
    localStorage.setItem("kissa:practice:rooms", JSON.stringify([{ ...room, role: "guest" }]));
    document.dispatchEvent(new Event("visibilitychange"));
  }, room);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(button(page, "Invite")).toHaveCount(0);
  await expect(page.getByText(room.title)).toBeVisible();
  await page.evaluate(() => {
    localStorage.removeItem("kissa:practice:rooms");
    window.dispatchEvent(new Event("online"));
  });
  await expect(page.getByText(room.title)).toHaveCount(0);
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
test("judges can type in the studio before and after exploring the sample", async ({ page }) => {
  await page.goto("/");
  await link(page, "Try a courtyard").click();
  const description = page.getByPlaceholder(/Describe a place/);
  await expect(description).toBeEditable();
  await button(page, "Sample courtyard").click();
  await expect(description).toBeHidden();
  await button(page, "Exit sample").click();
  await expect(description).toBeEditable();
  await description.fill("Neem ke ped ke neeche do charpai thi");
  await button(page, "Preview").click();
  await button(page, "Keep changes").click();
  await page.getByTitle("Undo", { exact: true }).click();
  await expect(button(page, "Sample courtyard")).toBeVisible();
});

test("RTL and long labels fit at narrow widths", async ({ page: p }) => {
  await p.setViewportSize({ width: 320, height: 640 });
  await p.emulateMedia({ reducedMotion: "reduce" });
  await p.goto("/");
  const picker = p.locator("header [role=combobox]");
  await picker.click();
  const languages = await p.getByRole("option").evaluateAll((options) =>
    options.map((el) => el.getAttribute("data-lang")!),
  );
  await picker.press("Escape");
  expect(languages).toHaveLength(23);
  for (const lang of languages) {
    await p.locator("header [role=combobox]").click();
    await p.locator('[role=option][data-lang="' + lang + '"]').click();
    await expect(p.locator("main")).toHaveAttribute(
      "dir",
      ["ur", "sd", "ks"].includes(lang) ? "rtl" : "ltr",
    );
    await expect(p.locator("main")).toHaveAttribute("lang", lang);
    await expect(p.locator("html")).toHaveAttribute("lang", lang);
    const courtyard = p.locator('a[href="/demo"]');
    await expect(courtyard).toBeVisible();
    if (lang === "en") await expect(courtyard).toHaveText("Try a courtyard");
    else if (lang === "hi") await expect(courtyard).toHaveText("आँगन देखें");
    else await expect(courtyard).not.toHaveText("Try a courtyard");
    const small = await p.locator("main a, main button, main summary").evaluateAll(
      (controls) => controls.filter((el) => {
        const rect = el.getBoundingClientRect();
        return rect.width && (rect.width < 44 || rect.height < 44 ||
          rect.left < -1 || rect.right > innerWidth + 1);
      }).map((el) => el.textContent?.trim()),
    );
    expect(small, lang).toEqual([]);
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
    // Wait for the hydrated link to request its prefetch. A native, pre-hydration
    // navigation blocks all Playwright queries until the intercepted request resolves.
    await pending;
    await start.click({ noWaitAfter: true });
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
  await main.locator("header").getByRole("combobox").click();
  await page.locator("[role=option][data-lang=ur]").click();
  await expect(main).toHaveAttribute("dir", "rtl");
  expect(await page.evaluate(() => document.body.scrollWidth)).toBe(320);
  await main.locator("header").getByRole("combobox").click();
  await page.locator("[role=option][data-lang=en]").click();
  await expect(email).toHaveValue(address);
  await button(page, "Send code").click();
  await page.getByLabel("Email code").fill("123456");
  await button(page, "Verify code").click();
  await expect(page).toHaveURL(/\/onboarding$/);
  await expect(art).toBeVisible();
  await expect(main.getByRole("combobox")).toHaveCount(1);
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

test("short phone keeps slideshow controls separate and keyboard accessible", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("/");
  const rotation = button(page, "Auto-advance memories");
  const next = button(page, "Next story");
  await rotation.scrollIntoViewIfNeeded();
  await expect(rotation).toHaveAttribute("aria-pressed", "false");
  for (const control of [rotation, next, page.locator("#listen button:has(svg circle)").first()]) {
    const rect = (await control.boundingBox())!;
    expect(rect.width).toBeGreaterThanOrEqual(44);
    expect(rect.height).toBeGreaterThanOrEqual(44);
    await control.click({ trial: true });
  }
  await rotation.click();
  await expect(rotation).toHaveAttribute("aria-pressed", "true");
  await rotation.press("Space");
  await expect(rotation).toHaveAttribute("aria-pressed", "false");
  await rotation.press("Tab");
  await expect(page.locator("#listen button:has(svg circle)").first()).toBeFocused();
});

test("entry links resolve and private routes stay protected after sign-out and Back", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const links = await page.locator("main a").evaluateAll((items) =>
    Array.from(new Set(items.map((el) => el.getAttribute("href")))),
  );
  for (const href of links) {
    expect(href).toBeTruthy();
    if (href!.startsWith("#")) {
      await expect(page.locator(href!)).toHaveCount(1);
    } else {
      expect(["/demo", "/login", "/walkthrough.html"]).toContain(href);
      expect((await page.request.get(href!)).ok()).toBe(true);
    }
  }
  await login(page);
  await link(page, "Settings").click();
  await expect(page.getByLabel("Display name")).toHaveValue("Riya");
  await button(page, "Sign out").click();
  await expect(page).toHaveURL(/\/(login)?$/);
  await page.goBack();
  await expect(page).toHaveURL(/\/(login)?$/);
  await expect(page.getByLabel("Display name")).toHaveCount(0);
  for (const url of ["/create", "/settings", "/dashboard", "/onboarding"]) {
    await page.goto(url);
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByLabel("Email address")).toBeVisible();
  }
});

test("keyboard entry reaches a private invitation without exposing the place to a guest", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 390, height: 820 });
  await page.goto("/");
  await page.locator("#start").getByRole("link", { name: "Start a place" }).press("Enter");
  const email = page.getByLabel("Email address");
  await email.fill("day4@example.invalid");
  await email.press("Enter");
  const code = page.getByLabel("Email code");
  await expect(code).toBeFocused();
  await code.fill("123456");
  await code.press("Enter");
  const name = page.getByLabel("Display name");
  await name.fill("Meera");
  const controls = page.locator("form").locator("button:not(:disabled), input, [role=combobox]");
  // The whole checkbox label is the touch target, not just the check mark.
  for (const control of await controls.all()) {
    await expect(control).toHaveAccessibleName(/\S/);
    const size = await control.evaluate((el) => {
      const target = el.matches('input[type="checkbox"]') ? el.closest("label")! : el;
      const { width, height } = target.getBoundingClientRect();
      return Math.min(width, height);
    });
    expect(size).toBeGreaterThanOrEqual(44);
  }
  await name.press("Tab");
  await expect(page.locator("form").getByRole("combobox").first()).toBeFocused();
  await button(page, "Continue").press("Enter");
  await link(page, "Create a place").press("Enter");
  const title = page.getByLabel("Place name");
  await title.fill("A fictional summer terrace");
  await title.press("Enter");
  await button(page, "My places").press("Enter");
  // The outgoing room also has an Invite button while the dashboard loads.
  const place = page.getByRole("listitem").filter({ hasText: "A fictional summer terrace" });
  await place.getByRole("button", { name: "Invite", exact: true }).press("Enter");
  const dialog = page.getByRole("dialog");
  await expect(dialog).toHaveAccessibleDescription("A fictional summer terrace");
  await button(page, "Create invitation").press("Enter");
  const field = dialog.getByRole("textbox");
  await expect(field).toBeFocused();
  const invitation = await field.inputValue();
  const guest = await page.context().newPage();
  await guest.goto(invitation);
  const join = button(guest, "Join as a guest");
  await expect(join).toBeEnabled();
  await expect(guest.locator("main")).not.toContainText("A fictional summer terrace");
  await join.press("Enter");
  await button(guest, "Edit house manually").click();
  await expect(guest.getByText("Revision 0", { exact: true })).toBeVisible();
  await expect(button(guest, "Invite")).toHaveCount(0);
});

test("large dashboard keeps long and duplicate names reachable in RTL and at 200% reflow", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await login(page);
  const title = "گھر".repeat(40);
  await page.evaluate((name) => {
    const rooms = Array.from({ length: 60 }, (_, i) => ({
      id: "practice-00000000-0000-0000-0000-" + String(i).padStart(12, "0"),
      title: i % 2 ? name : "बचपन का आँगन ".repeat(8),
      role: "host", revision: i, updatedAt: "2026-12-26T00:00:00Z",
    }));
    localStorage.setItem("kissa:practice:rooms", JSON.stringify(rooms));
  }, title);
  await page.reload();
  const cards = page.getByRole("listitem");
  await expect(cards).toHaveCount(60);
  // A 1280 x 720 display at 200% browser zoom has a 640 x 360 CSS viewport.
  for (const [width, height, language] of [[640, 360, "hi"], [320, 568, "ur"]] as const) {
    await page.setViewportSize({ width, height });
    await page.locator("header [role=combobox]").click();
    await page.locator('[role=option][data-lang="' + language + '"]').click();
    await expect(page.locator("main")).toHaveAttribute("dir", language === "ur" ? "rtl" : "ltr");
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    const last = cards.last();
    await last.scrollIntoViewIfNeeded();
    await expect(last.getByRole("link")).toContainText("000059");
    await expect(last.getByRole("link")).toHaveAttribute("title", title);
    const invite = last.getByRole("button", {name: language==="hi" ? /आमंत्रित/ : /دعوت/});
    await expect(invite).toHaveAccessibleDescription(title + " 000059");
    await invite.press("Enter");
    const dialog = page.getByRole("dialog");
    await expect(dialog).toHaveAccessibleDescription(title + " · 000059");
    await expect(dialog.getByRole("textbox")).toHaveCount(0);
    expect(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
    await page.keyboard.press("Escape");
    await expect(invite).toBeFocused();
    await expect(invite).toBeInViewport();
  }
});

test("shortening the visible viewport preserves form input and keyboard language navigation", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/login");
  await expect(page).toHaveTitle("Sign in · Kissa");
  const email = page.getByLabel("Email address");
  await email.fill("fictional@example.invalid");
  await page.setViewportSize({ width: 390, height: 340 });
  await expect(email).toBeFocused();
  await expect(email).toHaveValue("fictional@example.invalid");
  await email.press("Tab");
  await expect(button(page, "Send code")).toBeFocused();
  await expect(button(page, "Send code")).toBeInViewport();
  const picker = page.locator("header").getByRole("combobox");
  await picker.focus();
  await picker.press("End");
  await expect(page.locator('[role=option][data-lang=ur]')).toBeInViewport();
  await picker.press("Escape");
  await expect(picker).toBeFocused();
  await expect(email).toHaveValue("fictional@example.invalid");
});

test("closing the language list resets keyboard search immediately", async ({ page }) => {
  await page.goto("/login");
  const picker = page.locator("header").getByRole("combobox");
  await picker.focus();
  // Keep both searches within the typeahead window even on a slow runner.
  await page.clock.setFixedTime(new Date());
  await picker.press("t");
  await expect(page.locator('[role=option][data-active=true]')).toHaveAttribute("data-lang", "ta");
  await picker.press("Escape");
  await picker.press("u");
  await expect(page.locator('[role=option][data-active=true]')).toHaveAttribute("data-lang", "ur");
  await picker.press("Enter");
  await expect(picker).toHaveAttribute("value", "ur");
});

test("language list stays inside the visible viewport at 2x magnification", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/login");
  const picker = page.locator("header").getByRole("combobox");
  await picker.press("End");
  const list = page.getByRole("listbox");
  await expect(list).toBeVisible();
  const session = await page.context().newCDPSession(page);
  try {
    await session.send("Emulation.setPageScaleFactor", { pageScaleFactor: 2 });
    await expect.poll(() => list.evaluate((el) => {
      const bounds = el.getBoundingClientRect();
      const viewport = window.visualViewport!;
      const active = el.querySelector('[data-active="true"]')!.getBoundingClientRect();
      return viewport.scale === 2 &&
        bounds.left >= viewport.offsetLeft - 1 &&
        bounds.right <= viewport.offsetLeft + viewport.width + 1 &&
        bounds.top >= viewport.offsetTop - 1 &&
        bounds.bottom <= viewport.offsetTop + viewport.height + 1 &&
        active.top >= bounds.top - 1 && active.bottom <= bounds.bottom + 1;
    })).toBe(true);
    await picker.press("Escape");
    await expect(picker).toBeFocused();
  } finally {
    await session.send("Emulation.setPageScaleFactor", { pageScaleFactor: 1 });
    await session.detach();
  }
});

test("one language choice configures the whole first visit", async ({ page }) => {
  await page.goto("/login");
  const languages = page.getByRole("combobox").last();
  await languages.click();
  await expect(page.getByRole("option")).toHaveCount(23);
  await page.locator('[role=option][data-lang=hi]').click();
  await expect(page.locator("main")).toHaveAttribute("lang", "hi");
  await expect(languages.locator("bdi")).toHaveCSS("color", "rgb(255, 253, 247)");
  await languages.click();
  await page.locator('[role=option][data-lang=ta]').click();
  await expect(page.locator("main")).toHaveAttribute("lang", "ta");
  await expect(page.locator("header bdi")).toHaveText("தமிழ்");
  await languages.click();
  await page.locator('[role=option][data-lang=en]').click();
  await page.getByLabel("Email address").fill("welcome@example.invalid");
  await button(page, "Send code").click();
  await page.getByLabel("Email code").fill("123456");
  await button(page, "Verify code").click();
  await page.getByLabel("Display name").fill("Nani");
  const picker = page.getByRole("combobox");
  await expect(picker).toHaveCount(1);
  await picker.click();
  await page.locator("[role=option][data-lang=hi]").click();
  await page.locator("form button[type=button][aria-expanded]").last().click();
  for (const control of await page.getByRole("combobox").all())
    await expect(control).toHaveAttribute("value", "hi");
  await expect(page.getByRole("combobox")).toHaveCount(4);
});

test("small phone keeps the player steady and lets the visitor switch the closing scene", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.evaluate(() => document.fonts.ready);
  const gallery = page.locator("#listen");
  await gallery.evaluate(el => el.scrollIntoView({ behavior: "instant" }));
  const choices = gallery.getByRole("group").getByRole("button");
  await expect(choices).toHaveCount(4);
  const first = await choices.first().boundingBox();
  for (const index of [1, 2, 3, 0]) {
    await choices.nth(index).click();
    await expect(choices.nth(index)).toHaveAttribute("aria-pressed", "true");
    const location = await choices.first().boundingBox();
    expect(Math.abs(location!.y - first!.y)).toBeLessThan(2);
  }
  const radio = page.locator("#together figcaption button");
  await radio.click();
  await expect(choices.nth(2)).toHaveAttribute("aria-pressed", "true");
  const tour = page.locator("#questions a[href='/walkthrough.html']");
  await expect(tour).toBeVisible();
  await expect(tour).toContainText("2:10");
  const footer = page.locator("footer");
  await footer.getByRole("button", { name: "City" }).click();
  await expect(footer.locator("img[data-selected=true]")).toHaveAttribute("src", "/story/city.webp");
  await footer.getByRole("button", { name: "Village" }).click();
  await expect(footer.locator("img[data-selected=true]")).toHaveAttribute("src", "/story/street.webp");
});
