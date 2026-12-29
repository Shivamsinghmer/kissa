import { test, expect, type Page } from "@playwright/test";
import { PerspectiveCamera, Vector3 } from "three";

const oldHistory = [
  [],
  ["floor"],
  ["floor", "back", "left", "right"],
  ["floor", "back", "left", "right", "neem", "charpai", "charpai"],
  ["floor", "back", "left", "right", "neem", "charpai", "charpai", "radio"],
];

async function saved(page: Page) {
  return page.evaluate(() =>
    JSON.parse(localStorage.getItem("kissa:demo:v2") ?? "[]"),
  );
}

test.use({ hasTouch: true });

test("room story can be saved with a phone keyboard reducing the viewport", async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 854 });
  await page.goto("/room/demo-home");
  await expect(page.locator('meta[name="viewport"]')).toHaveAttribute(
    "content", /interactive-widget=resizes-content/,
  );
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  await button("Try a furnished courtyard").click();
  await button("Keep changes").click();
  await page.getByLabel("Select object").selectOption({ label: "Charpai 2" });
  await button("Open memories").click();
  await button("Add a story").click();
  await page.getByLabel("Your story").fill("We read under the neem tree.");
  await page.setViewportSize({ width: 412, height: 460 });
  await button("Save").tap();
  await expect(page.getByRole("article").getByText("We read under the neem tree.", { exact: true })).toBeVisible();
});

test("the games picker loads only the selected model and keeps it after reload", async ({ page }) => {
  const models = new Set<string>();
  page.on("request", request => {
    const path = new URL(request.url()).pathname;
    if (path.startsWith("/models/household/")) models.add(path);
  });
  await page.goto("/demo");
  const add = page.getByLabel("Add objects");
  await expect(add.locator('option[value^="household:"]')).toHaveCount(42);
  expect(models.size).toBe(0);
  const kite = "/models/household/kite.glb";
  const loaded = page.waitForResponse(r => r.url().endsWith(kite) && r.ok());
  await add.selectOption("household:kite");
  await loaded;
  await expect(page.locator(".marker-tag")).toHaveText("Kite");
  await expect(page.locator(".marker-tag")).toHaveAttribute("data-model", "kite");
  expect(await saved(page)).toEqual([]);
  await page.getByRole("button", { name: "Keep changes" }).click();
  await page.reload();
  await expect(page.locator(".marker-tag")).toHaveText("Kite");
  await expect(page.locator(".marker-tag")).toHaveAttribute("data-model", "kite");
  expect([...models]).toEqual([kite]);
});

test("the mobile command mic keeps dictation editable and cancellation preserves typing", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    class Speech {
      onresult?: (event: { results: { transcript: string }[][] }) => void;
      start() {}
      stop() { this.onresult?.({ results: [[{ transcript: "Add a radio" }]] }); }
      abort() { this.stop(); } // Some browsers deliver a late result after cancellation.
    }
    Object.defineProperty(window, "SpeechRecognition", { value: Speech });
  });
  await page.goto("/demo");
  const mic = page.getByRole("button", { name: "Record scene command" });
  const input = page.getByPlaceholder(/Describe a place/);
  await input.fill("Keep this");
  await expect(mic).toBeInViewport();
  await mic.tap(); // No consent. Playwright dismisses unhandled dialogs.
  await expect(input).toBeEnabled();
  page.on("dialog", dialog => dialog.accept());
  await mic.tap();
  await expect(input).toBeDisabled();
  await page.getByRole("button", { name: "Cancel recording" }).tap();
  await expect(input).toHaveValue("Keep this");
  await mic.tap();
  await page.getByRole("button", { name: "Stop recording" }).tap();
  await expect(input).toHaveValue("Add a radio");
  await input.fill("Add a neem");
  await expect(page.getByRole("button", { name: "Keep changes" })).toHaveCount(0);
  expect(await saved(page)).toEqual([]);
});

test("a missing object needs a named preview before it can hold a memory on mobile", async ({ page }) => {
  test.setTimeout(90000);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/demo");
  const action = (name: string) => page.getByRole("button", { name, exact: true });
  const pick = page.getByRole("combobox", { name: "Objects", exact: true });
  const input = page.getByPlaceholder(/Describe a place/);
  await page.getByLabel("Add objects").selectOption("radio");
  await action("Keep changes").click();
  const before = await saved(page);
  await input.fill("Add a sewing machine");
  await action("Preview").click();
  await action("Add a named marker").click();
  const name = page.getByLabel("Object name");
  await expect(name).toHaveValue("sewing machine");
  await name.fill(" ");
  await expect(action("Preview marker")).toBeDisabled();
  await name.fill("सिलाई मशीन");
  await action("Preview marker").click();
  await expect(page.locator(".marker-tag")).toHaveText("सिलाई मशीन");
  await expect(page.locator(".kissa-marker-wrapper")).toHaveCSS("pointer-events", "none");
  expect(await saved(page)).toEqual(before);
  await action("Discard").click();
  await expect(page.locator(".marker-tag")).toHaveCount(0);
  expect(await saved(page)).toEqual(before);
  await page.getByLabel("Add objects").selectOption("marker");
  await name.fill("सिलाई मशीन");
  await action("Preview marker").click();
  await action("Keep changes").click();
  const id = await pick.inputValue();
  expect(id).toMatch(/^marker-/);
  await page.reload();
  await pick.selectOption(id);
  await action("Voices").click();
  await expect(action("Add a memory")).toHaveCount(1);
  await action("Add a memory").click();
  await expect(page.getByRole("dialog")).toContainText("सिलाई मशीन");
  await page.getByLabel("Describe a detail").fill("A little brass wheel");
  await action("Save memory").click();
  await expect(page.locator(".voice-card .original")).toHaveText("A little brass wheel");
  await pick.selectOption("radio-1");
  await expect(page.locator(".voice-card")).not.toContainText("A little brass wheel");
  await action("Voices").click();
  await page.getByTitle("Undo", { exact: true }).click();
  expect(await saved(page)).toEqual(before);
});

test("empty, invalid and negated model replies leave the last approved layout alone", async ({ page }) => {
  await page.goto("/demo");
  await page.getByLabel("Add objects").selectOption("neem");
  await page.getByText("Keep changes").click();
  const original = await saved(page);
  for (const [reply, message] of [
    [{ actions: [] }, "Nothing changed."],
    [{ actions: ["missing"] }, "Invalid response."],
    [{ actions: [], clarification: "absence" }, "Nothing added."],
  ] as const) {
    await page.route("**/api/memory", (r) => r.fulfill({ json: reply }), { times: 1 });
    await page.getByPlaceholder(/Describe a place/).fill("A swing");
    await page.getByRole("button", { name: "Preview", exact: true }).click();
    await expect(page.locator(".studio-composer")).toContainText(message);
    await expect(page.getByText("Keep changes")).toHaveCount(0);
    expect(await saved(page)).toEqual(original);
  }
});

test("a practice host and invited guest compare, discard and approve after an interrupted write", async ({
  page, context,
}) => {
  test.setTimeout(120000);
  const other = await context.newPage();
  const button = (p: Page, name: string) => p.getByRole("button", { name, exact: true });
  await other.setViewportSize({width:390,height:844});
  await page.goto("/login");
  await page.getByLabel("Email address").fill("editor@example.invalid");
  await button(page,"Send code").click();
  await expect(page.getByText(/Practice code/)).toBeVisible();
  await page.getByLabel("Email code").fill("123456");
  await button(page,"Verify code").click();
  await page.getByLabel("Display name").fill("Meera");
  await button(page,"Continue").click();
  await page.getByRole("link",{name:"Create a place",exact:true}).click();
  await page.getByLabel("Place name").fill("Dadi’s courtyard");
  await button(page,"Create a place").click();
  await expect(page).toHaveURL(/\/room\/practice-/);
  await button(page,"Invite").click();
  await button(page,"Create invitation").click();
  const invitation = await page.getByRole("dialog").locator("input").inputValue();
  await button(page,"Close").click();
  await other.goto(invitation);
  await button(other,"Join as a guest").click();
  await expect(other).toHaveURL(page.url());
  await expect(button(other,"Invite")).toHaveCount(0);
  // Private practice homes now open in guided mode. The host uses the wall
  // editor and the guest can return to guided approval after a reload.
  for (const p of [page, other]) await button(p,"Edit house manually").click();
  await expect(other.getByText("Revision 0")).toBeVisible();
  const share = async (asset: string) => {
    await page.getByLabel("Add to room").selectOption(asset);
    await button(page, "Share preview across tabs").click();
    await expect(button(other, "Approve")).toBeVisible();
    await expect(other.getByText("Revision 0")).toBeVisible();
  };
  await share("left");
  await button(other, "Compare with saved room").click();
  await expect(other.getByLabel("Select object")).toHaveCount(0);
  await expect(button(other,"Approve")).toHaveCount(0);
  await button(other, "View preview").click();
  await button(other, "Discard").click();
  await expect(page.getByLabel("Add to room")).toBeVisible();
  await share("back");
  await other.reload();
  await expect(other.getByText(/Shared preview/)).toBeVisible();
  await button(other,"Floor plan").click();
  await expect(button(other, "Yes, keep this")).toBeInViewport();
  await other.screenshot({path:"test-results/shared-preview.png", animations:"disabled"});
  await other.evaluate(() => {
    const write = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key.startsWith("kissa:floor-plan:v1:practice-")) {
        Storage.prototype.setItem = write;
        throw new DOMException("Interrupted", "QuotaExceededError");
      }
      return write.call(this, key, value);
    };
  });
  await button(other,"Yes, keep this").click();
  await expect(other.getByRole("main").getByRole("alert")).toContainText("Couldn’t save");
  await expect(page.getByText("Revision 0")).toBeVisible();
  await expect(button(page,"Approve")).toBeVisible();
  await expect(button(other,"Yes, keep this")).toBeVisible();
  expect(await other.evaluate(() => {
    const key = "kissa:floor-plan:v1:" + location.pathname.split("/").at(-1);
    return JSON.parse(localStorage.getItem(key)!).revision;
  })).toBe(0);
  await button(other,"Yes, keep this").click();
  await expect(page.getByText("Revision 1")).toBeVisible();
  for (const p of [page, other]) {
    await p.reload();
    await button(p,"Edit house manually").click();
    await expect(p.getByText("Revision 1")).toBeVisible();
    const list = p.getByLabel("Select object");
    await expect(list.locator("option[value=left-1]")).toHaveCount(0);
    await expect(list.locator("option[value=back-1]")).toHaveCount(1);
    await list.selectOption("back-1");
    await expect(p.locator("aside")).toHaveAttribute("data-object-id","back-1");
    await expect(p.locator("aside")).toHaveAttribute("data-object-label","Back wall");
  }
  await button(page,"Undo").click();
  await expect(other.getByText("Revision 2")).toBeVisible();
  await expect(other.getByLabel("Select object")).toHaveCount(0);
  await expect(other.locator("aside")).not.toHaveAttribute("data-object-id","back-1");
  await page.goto("/room/demo-home");
  await expect(page.getByText("Revision 0")).toBeVisible();
});

test("a spoken or typed move waits for the right charpai", async ({ page }) => {
  await page.goto("/demo");
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  await click("Examples");
  await click("Neem + two charpais");
  await click("Preview");
  await click("Keep changes");
  const before = await saved(page);
  await page.getByRole("textbox").fill("Move the charpai right");
  await click("Preview");
  await expect(page.getByText("Which charpai?")).toBeVisible();
  await click("Charpai 2");
  await expect(page.getByLabel("Position")).toContainText("-1.25");
  expect(await saved(page)).toEqual(before);
  await click("Keep changes");
  const after = (await saved(page)).at(-1);
  expect(after[1]).toEqual(before.at(-1)[1]);
  expect(after[2]).toEqual({ ...before.at(-1)[2], x: -1.25 });
});
for (const width of [390, 1280]) {
  test("select, preview and undo by identity at " + width, async ({ page }) => {
    test.setTimeout(60000);
    const height = 820;
    await page.setViewportSize({ width, height });
    await page.addInitScript((steps) => {
      if (!sessionStorage.getItem("seeded")) {
        localStorage.setItem("kissa:demo:v1", JSON.stringify(steps));
        sessionStorage.setItem("seeded", "1");
      }
    }, oldHistory);
    await page.goto("/demo");
    const picker = page.getByRole("combobox", { name: "Objects", exact: true });
    await expect(picker).toBeVisible();
    const initial = await saved(page);
    expect(initial.at(-1)).toHaveLength(8);
    expect(
      await page.evaluate(() => localStorage.getItem("kissa:demo:v1")),
    ).toBeNull();
    const camera = new PerspectiveCamera(36, width / height);
    camera.position
      .set(9, 9, 13)
      .multiplyScalar(Math.max(1, (0.94 * height) / width));
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
    const point = (x: number, y: number, z: number): [number, number] => {
      const p = new Vector3(x, y, z).project(camera);
      return [((1 + p.x) * width) / 2, ((1 - p.y) * height) / 2];
    };
    const tap = (x: number, y: number) =>
      width === 390 ? page.touchscreen.tap(x, y) : page.mouse.click(x, y);
    const first = point(-1.5, 0.53, 0);
    const second = point(-1.5, 0.53, 1.75);
    await expect(page.locator("canvas")).toBeVisible();
    await expect(async () => {
      await tap(...first);
      await expect(picker).toHaveValue("bed-1", { timeout: 500 });
    }).toPass({ timeout: 12000 });
    // The first bed can be picked while the GLBs are still loading.
    await expect(page.locator(".scene-viewport")).toHaveAttribute("aria-busy", "false");
    await tap(...second);
    await expect(picker).toHaveValue("bed-2");
    await page.getByTitle("Reset view").click();
    await page.getByLabel("Language").selectOption("hi");
    await expect(
      page.getByRole("combobox", { name: "वस्तुएँ", exact: true }),
    ).toHaveValue("bed-2");
    await page.getByLabel("Language").selectOption("en");
    const right = page.getByRole("button", { name: "Move right 25 cm" });
    await right.click();
    await expect(page.getByLabel("Position")).toContainText("-1.25");
    await page.screenshot({
      animations: "disabled",
      path: "test-results/day1-" + width + ".png",
    });
    expect(await saved(page)).toEqual(initial);
    await page.getByRole("button", { name: "Discard" }).click();
    await expect(page.getByLabel("Position")).toContainText("-1.50");
    expect(await saved(page)).toEqual(initial);
    await tap(...point(1, 0, 1.8));
    await expect(picker).toHaveValue("");
    await picker.focus();
    await picker.press("End");
    await picker.press("ArrowUp");
    await expect(picker).toHaveValue("bed-2");
    await right.click();
    await page.getByRole("button", { name: "Keep changes" }).click();
    await expect(right).toBeVisible();
    const moved = await saved(page);
    expect(moved.at(-1)).toEqual(
      initial
        .at(-1)
        .map((o: { id: string }) =>
          o.id === "bed-2" ? { ...o, x: -1.25 } : o,
        ),
    );
    await right.click();
    await page.reload();
    await expect(picker).toBeVisible();
    expect(await saved(page)).toEqual(moved);
    await picker.selectOption("bed-2");
    await expect(page.getByLabel("Position")).toContainText("-1.25");
    await page.getByTitle("Undo").click();
    await expect(picker).toHaveValue("bed-2");
    await expect(page.getByLabel("Position")).toContainText("-1.50");
    expect(await saved(page)).toEqual(initial);
    await expect(page.locator("canvas")).toBeVisible();
    await page.mouse.move(...first);
    await page.mouse.down();
    await page.mouse.move(first[0] + 50, first[1] + 20, { steps: 5 });
    await page.mouse.move(...first, { steps: 5 });
    await page.mouse.up();
    await expect(picker).toHaveValue("bed-2");
    await page.getByTitle("Undo").click();
    await page.getByTitle("Undo").click();
    await expect(picker).toHaveValue("");
  });
}

test("studio styling leaves other pages and nested panels alone", async ({
  page,
}) => {
  await page.goto("/demo");
  await expect(page.locator(".studio-composer")).toBeVisible();
  const positions = await page.evaluate(() => {
    const studio = document.querySelector(".kissa-studio")!;
    return [document.body, studio].flatMap((parent) => {
      const panel = document.createElement("div");
      panel.innerHTML =
        "<main><header><h1>Title</h1></header><section><aside><details open><form><button>Save</button></form></details></aside></section></main>";
      parent.append(panel);
      return Array.from(
        panel.querySelectorAll("*"),
        (el) => getComputedStyle(el).position,
      );
    });
  });
  expect(new Set(positions)).toEqual(new Set(["static"]));
});
test("inspect the furnished courtyard and reopen saved props", async ({
  page,
}) => {
  test.setTimeout(90000);
  const errors: string[] = [];
  const loaded = new Set<string>();
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (msg) => {
    if (msg.type() === "error" && !msg.location().url.endsWith("/favicon.ico"))
      errors.push(msg.location().url + " " + msg.text());
  });
  page.on("response", (r) => {
    if (r.ok() && r.url().endsWith(".glb")) loaded.add(r.url());
  });
  await page.setViewportSize({ width: 1280, height: 820 });
  await page.goto("/demo");
  const menu = page.getByLabel("Add objects");
  await menu.selectOption("all");
  await page.getByText("Keep changes").click();
  const waitForModels = async () => {
    await expect.poll(() => loaded.size, { timeout: 20000 }).toBe(12);
    await expect(page.locator(".scene-viewport")).toHaveAttribute(
      "aria-busy",
      "false",
      { timeout: 20000 },
    );
  };
  await waitForModels();
  const capture = async (name: string) => {
    if (!process.env.KISSA_CAPTURE_MODELS) return;
    await page.evaluate(
      () =>
        new Promise<void>((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
        ),
    );
    await page.screenshot({
      path: "test-results/" + name + ".png",
      animations: "disabled",
    });
  };
  await capture("full");
  const picker = page.getByRole("combobox", { name: "Objects", exact: true });
  for (const name of [
    "charpai",
    "radio",
    "matka",
    "tulsi",
    "pump",
    "trunk",
    "chair",
    "lantern",
    "tea",
    "neem",
  ]) {
    await picker.selectOption(name === "charpai" ? "bed-1" : name + "-1");
    await page.getByTitle("View up close").click();
    await expect(page.getByTitle("View up close")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await capture(name);
  }
  await page.getByTitle("Reset view").click();
  await page.setViewportSize({ width: 390, height: 820 });
  loaded.clear();
  await page.reload();
  await expect(picker.locator("option")).toHaveCount(16);
  await expect(page.locator("canvas")).toBeVisible();
  await waitForModels();
  await capture("mobile");
  expect(errors).toEqual([]);
});
test("walk from the village, tell a story, preview and keep a city house", async ({
  page,
}) => {
  // This full journey includes two WebGL mounts on the CPU-only CI runner.
  // Keep the individual walk and dialog deadlines independent of this budget.
  test.setTimeout(process.env.CI ? 240000 : 120000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error" && !m.location().url.endsWith("/favicon.ico"))
      errors.push(m.text());
  });
  const shot = async (name: string) => {
    if (!process.env.KISSA_CAPTURE_MODELS) return;
    await page.waitForTimeout(1100);
    await page.screenshot({
      path: "test-results/" + name + ".png",
      animations: "disabled",
    });
  };
  await page.setViewportSize({ width: 1280, height: 820 });
  await page.goto("/demo");
  await page.getByRole("button", { name: "Explore village" }).click();
  const walk = page.getByRole("combobox", { name: "Walk to" });
  await expect(walk).toBeVisible();
  await expect(page.locator("canvas")).toBeVisible();
  await shot("street");
  await walk.selectOption("flowers-stall");
  await expect(
    page.getByText("What flowers grew near your front door?"),
  ).toBeVisible({ timeout: 30000 });
  await shot("flowers");
  await page.keyboard.press("Escape");
  await walk.selectOption("pump-1");
  await expect(
    page.getByRole("button", { name: "Stop walking" }),
  ).toBeVisible();
  const reply = page.getByLabel("Your reply");
  await expect(reply).toBeVisible({ timeout: 45000 });
  await shot("story");
  await reply.fill("We filled our bucket here.");
  await page.getByRole("button", { name: "Send reply" }).click();
  await expect(page.getByText(/Your replies/)).toBeVisible();
  await page.getByRole("button", { name: "Close conversation" }).click();
  await page.getByRole("button", { name: "Build house" }).click();
  await page
    .getByLabel("Describe your house")
    .fill("Blue city house, kitchen on the right, bedroom on the left");
  await page.getByText("Preview description").click();
  await expect(page.getByLabel("Right wing")).toHaveValue("kitchen");
  await expect(page.getByLabel("Setting")).toHaveValue("city");
  await shot("builder");
  await page.getByRole("button", { name: "Discard", exact: true }).click();
  expect(
    await page.evaluate(() => localStorage.getItem("kissa:house:v1")),
  ).toBeNull();
  await page.getByRole("button", { name: "Build house" }).click();
  await page.getByLabel("Setting").selectOption("city");
  await page.getByLabel("Exterior").selectOption("blue");
  await page.getByLabel("Right wing").selectOption("kitchen");
  await page.getByText("Keep house").click();
  await shot("city");
  await page.getByRole("button", { name: "Go home" }).click();
  await expect(
    page.getByRole("button", { name: "Stop walking" }),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "Stop walking" })).toBeHidden({
    timeout: 35000,
  });
  await shot("inside");
  await page.reload();
  await page.setViewportSize({ width: 390, height: 820 });
  await page.getByRole("button", { name: "Explore city" }).click();
  await expect(walk.locator("option[value=right-kitchen-4]")).toHaveCount(1);
  await shot("street-mobile");
  await page.getByRole("button", { name: "Build house" }).click();
  await expect(page.getByLabel("Right wing")).toHaveValue("kitchen");
  await shot("builder-mobile");
  await page.getByRole("button", { name: "Discard", exact: true }).click();
  await page.getByRole("button", { name: "Undo house" }).click();
  await page.getByRole("button", { name: "Studio" }).click();
  await expect(page.getByRole("heading")).toBeVisible();
  expect(errors).toEqual([]);
});
test("walk by tapping the road and interrupt the route with the keyboard", async ({
  page,
}) => {
  test.setTimeout(60000);
  await page.setViewportSize({ width: 1280, height: 820 });
  await page.goto("/demo");
  await page.getByRole("button", { name: "Explore village" }).click();
  await expect(page.locator("canvas")).toBeVisible();
  const stop = page.getByRole("button", { name: "Stop walking" });
  await expect(async () => {
    await page.touchscreen.tap(410, 498);
    await expect(stop).toBeVisible({ timeout: 900 });
  }).toPass({ timeout: 10000 });
  await page.keyboard.down("w");
  await expect(stop).toBeHidden();
  await page.keyboard.up("w");
  await page.getByRole("button", { name: "Map", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Map", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Studio" }).click();
  await page.getByLabel("Language").selectOption("hi");
  await page.getByRole("button", { name: "गाँव घूमें" }).click();
  await expect(page.getByRole("button", { name: "घर बनाएँ" })).toBeVisible();
});
test("voice view resolves the correct charpai after switching views", async ({
  page,
}) => {
  await page.goto("/demo");
  await page.getByRole("button", { name: "Examples", exact: true }).click();
  await page.getByText("Neem + two charpais").click();
  await page.getByRole("button", { name: "Preview" }).click();
  await page.getByText("Keep changes").click();
  const picker = page.getByRole("combobox", { name: "Objects", exact: true });
  await picker.selectOption("bed-1");
  await page.getByRole("button", { name: "Voices" }).click();
  await expect(page.getByText(/Nobody has described/)).toBeVisible();
  await page.getByRole("button", { name: "Add a memory" }).click();
  await page.getByLabel("Describe a detail").fill("First bed");
  const world = page.locator(".world");
  await expect(world.locator("canvas")).toBeVisible();
  // Simulate a slow first visit without depending on a hashed chunk name.
  let release!: () => void;
  const paused = new Promise<void>((resolve) => { release = resolve; });
  await page.route("**/_next/static/chunks/*.js*", async (route) => {
    await paused;
    await route.continue();
  });
  try {
    await page.getByRole("button", { name: "Save memory" }).click();
    await expect(page.locator(".voice-card .original")).toHaveText("First bed");
    await expect(world.locator("canvas")).toBeVisible();
  } finally {
    release();
  }
  await expect(world).toHaveAttribute("data-renderer", "voices", { timeout: 15000 });
  await expect(world.locator("canvas")).toBeVisible();
  await picker.selectOption("bed-2");
  await expect(page.getByText(/Nobody has described/)).toBeVisible();
  await page.getByRole("button", { name: "Voices" }).click();
  await expect(picker).toHaveValue("bed-2");
});

test("reduced motion keeps guided travel and furniture controls usable", async ({ page }) => {
  test.setTimeout(90000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/demo");
  await page.getByRole("button", { name: "Explore village" }).click();
  const menu = page.getByRole("combobox", { name: "Walk to" });
  await menu.selectOption("left-kitchen-fridge");
  const open = page.getByRole("button", { name: "Open fridge" });
  await expect(open).toBeVisible({ timeout: 30000 });
  await open.click();
  await expect(page.getByRole("button", { name: "Close fridge" })).toBeVisible();
  await page.getByRole("button", { name: "Close conversation" }).click();
  await menu.selectOption("right-bedroom-wardrobe");
  await expect(page.getByRole("button", { name: "Open wardrobe" })).toBeVisible();
});

test("use furniture in each wing and keep the TV on during the walk", async ({
  page,
}) => {
  test.setTimeout(180000);
  const failed: string[] = [];
  const models = new Set<string>();
  page.on("pageerror", (error) => failed.push(error.message));
  page.on("response", (res) => {
    if (!res.url().endsWith(".glb")) return;
    if (!res.ok()) failed.push(res.url());
    else models.add(res.url());
  });
  await page.goto("/demo");
  await page.getByRole("button", { name: "Explore village" }).click();
  const menu = page.getByRole("combobox", { name: "Walk to" });
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  // The courtyard wall GLB is loaded by the editor. Walk uses the 11 other
  // courtyard files and the 12 interior files.
  await expect
    .poll(() => models.size, { timeout: 40000 })
    .toBeGreaterThanOrEqual(23);
  for (const [id, start, end] of [
    ["back-living-television", "Switch on TV", "Switch off TV"],
    ["left-kitchen-fridge", "Open fridge", "Close fridge"],
    ["right-bedroom-wardrobe", "Open wardrobe", "Close wardrobe"],
    ["back-living-television", "Switch off TV", "Switch on TV"],
  ]) {
    await menu.selectOption(id);
    await expect(button(start)).toBeVisible({ timeout: 40000 });
    await button(start).click();
    await expect(button(end)).toBeVisible();
    await expect(page.getByLabel("Your reply")).toBeVisible();
    await button("Close conversation").click();
  }
  expect(failed).toEqual([]);
});
