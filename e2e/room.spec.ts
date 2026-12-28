import { test, expect, type Page } from "@playwright/test";
import roomLabels from "../messages/studio/room.json";
const path = "/room/demo-home";
const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });
const pick = (page: Page, id: string) =>
  page.getByLabel("Select object").selectOption(id);
test("childhood objects use the room preview and retain their memory target", async ({ page }) => {
  await page.goto(path);
  const add = page.getByLabel("Add to room");
  await add.selectOption("household:gilli-danda");
  await button(page, "Discard").click();
  await expect(page.getByText("Revision 0")).toBeVisible();
  await add.selectOption("household:kanche");
  await button(page, "Keep changes").click();
  await expect(page.getByText("Revision 1")).toBeVisible();
  const id = await page.getByLabel("Select object").inputValue();
  await page.reload();
  await pick(page, id);
  await button(page, "Open memories").click();
  const panel = page.getByRole("dialog", { name: "Kanche" });
  await expect(panel.getByText("No stories for this object yet.")).toBeVisible();
  await button(page, "Add a story").click();
  const story = "We counted the green marbles twice.";
  await panel.getByLabel("Your story").fill(story);
  // Hold the practice lock so the draft cannot be mistaken for a saved story.
  const savedStory = panel.getByRole("article").getByText(story, { exact: true });
  await page.evaluate(() => new Promise<void>((locked) => {
    void navigator.locks.request("kissa:floor-plan:v1", () => new Promise<void>((release) => {
      window.addEventListener("release-practice-save", () => release(), { once: true });
      locked();
    }));
  }));
  await button(page, "Save").click();
  await expect(panel.getByLabel("Your story")).toBeDisabled();
  await expect(savedStory).toHaveCount(0);
  await page.evaluate(() => window.dispatchEvent(new Event("release-practice-save")));
  await expect(savedStory).toBeVisible();
  await page.reload();
  await pick(page, id);
  await button(page, "Open memories").click();
  await expect(savedStory).toBeVisible();
  await page.keyboard.press("Escape");
  await add.selectOption("household:kanche");
  await button(page, "Keep changes").click();
  await expect(page.getByText("Revision 2")).toBeVisible();
  await button(page, "Open memories").click();
  await expect(panel.getByText("No stories for this object yet.")).toBeVisible();
  await expect(savedStory).toHaveCount(0);
});
test("switching room languages preserves the draft and the selected object", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(path);
  const change = async (code: string) => {
    await page.locator("header [role=combobox]").click();
    await page.locator('[role=option][data-lang="' + code + '"]').click();
    await expect(page.locator("[data-kissa-room]")).toHaveAttribute("lang", code);
  };
  await page.getByLabel("Add to room").selectOption("marker");
  await page.getByLabel("Object name").fill("सिलाई मशीन");
  await button(page, "Preview marker").click();
  await change("ur");
  await expect(page.locator("[data-kissa-room]")).toHaveAttribute("dir", "rtl");
  await button(page, roomLabels.ur["Keep changes"]).click();
  // The picker exists during preview. Its selection follows the async Web Lock save.
  const picker = page.getByLabel(roomLabels.ur["Select object"]);
  await expect(picker).toHaveValue(/^[a-f0-9-]{36}$/);
  const selection = await picker.inputValue();
  await change("bn");
  await expect(page.getByLabel(roomLabels.bn["Select object"])).toHaveValue(selection);
  await expect(page.locator("option:checked").filter({ hasText: "सिलाई मशीन" })).toHaveCount(1);
  await change("en");
  await expect(page.getByLabel("Select object")).toHaveValue(selection);
  await expect(page.getByText("Revision 1")).toBeVisible();
});
test("a named marker stays private to its confirmed object after reload and undo", async ({ page }) => {
  await page.setViewportSize({width: 390, height: 844});
  await page.goto(path);
  const add = async () => {
    await page.getByLabel("Add to room").selectOption("marker");
    await page.getByLabel("Object name").fill("सिलाई मशीन");
    await button(page, "Preview marker").click();
    await expect(button(page, "Open memories")).toHaveCount(0);
  };
  await add();
  await button(page, "Discard").click();
  await expect(page.getByText("Revision 0")).toBeVisible();
  await add();
  await button(page, "Keep changes").click();
  await expect(page.getByText("Revision 1")).toBeVisible();
  const picker = page.getByLabel("Select object");
  const id = await picker.inputValue();
  expect(id).toMatch(/^[a-f0-9-]{36}$/);
  await page.reload();
  await pick(page, id);
  await button(page, "Right 25 cm").click();
  await button(page, "Keep changes").click();
  await expect(page.getByText("Revision 2")).toBeVisible();
  await button(page, "Undo").click();
  await expect(page.getByText("Revision 3")).toBeVisible();
  await pick(page, id);
  await button(page, "Open memories").click();
  await expect(page.getByRole("dialog")).toContainText("सिलाई मशीन");
});
test("an interrupted local approval remains a preview and can be retried", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const write = Storage.prototype.setItem;
    let fail = true;
    Storage.prototype.setItem = function (key, value) {
      if (fail && key === "kissa:floor-plan:v1") {
        fail = false;
        throw new DOMException("Storage full", "QuotaExceededError");
      }
      return write.call(this, key, value);
    };
  });
  await page.goto(path);
  await page.getByLabel("Add to room").selectOption("left");
  await button(page, "Keep changes").click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "Couldn’t save",
  );
  await expect(page.getByText("Revision 0")).toBeVisible();
  await button(page, "Keep changes").click();
  await expect(page.getByText("Revision 1")).toBeVisible();
  await page.reload();
  await pick(page, "left-1");
});
test("a private room never falls through to the local editor", async ({
  page,
}) => {
  await page.goto("/room/00000000-0000-0000-0000-000000000000");
  await expect(page.getByRole("status")).toContainText("Sign in");
  await expect(page.locator("canvas")).toHaveCount(0);
  await expect(page.getByLabel("Add to room")).toHaveCount(0);
});
test("discard, accept, reload one wall, then undo an opening", async ({
  page,
}) => {
  test.setTimeout(75000);
  await page.goto(path);
  const add = page.getByLabel("Add to room");
  await add.selectOption("back");
  await button(page, "Discard").click();
  await page.reload();
  await expect(page.getByLabel("Select object")).toHaveCount(0);
  await add.selectOption("back");
  await button(page, "Keep changes").click();
  // Saving waits for the cross-tab lock. A click alone doesn't confirm a write.
  await expect(page.getByText("Revision 1", { exact: true })).toBeVisible();
  await page.reload();
  await pick(page, "back-1");
  await expect(
    page.getByLabel("Select object").locator("option[value='back-1']"),
  ).toHaveCount(1);
  await button(page, "Kitchen entrance").click();
  await button(page, "Keep changes").click();
  // Saving waits for the cross-tab lock. A click alone doesn't confirm a write.
  await expect(page.getByText("Revision 2", { exact: true })).toBeVisible();
  await page.reload();
  await pick(page, "back-1");
  await expect(button(page, "Kitchen entrance")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await button(page, "Undo").click();
  await expect(button(page, "Kitchen entrance")).toHaveAttribute(
    "aria-pressed",
    "false",
  );
  await expect(page.getByText("Revision 3")).toBeVisible();
});
test("two tabs require another preview before overwriting a newer edit", async ({
  page,
  context,
}) => {
  test.setTimeout(90000);
  await page.goto(path);
  await button(page, "Try a furnished courtyard").click();
  await button(page, "Keep changes").click();
  await button(page, "Floor plan").click();
  await pick(page, "bed-2");
  await button(page, "Right 25 cm").click();
  const other = await context.newPage();
  await other.goto(path);
  await pick(other, "back-1");
  await button(other, "Window").click();
  await button(other, "Keep changes").click();
  await expect(button(page, "Keep changes")).toHaveCount(0);
  await button(page, "Preview again").click();
  await button(page, "Keep changes").click();
  await expect(other.getByText("Revision 3")).toBeVisible();
  await expect(button(other, "Window")).toHaveAttribute("aria-pressed", "true");
  await pick(other, "bed-2");
  await expect(other.getByLabel("Position")).toContainText("-1.25");
});
test("returning from the floor plan keeps one live courtyard canvas", async ({ page }) => {
  test.setTimeout(60000);
  await page.setViewportSize({ width: 390, height: 820 });
  await page.goto(path);
  await button(page, "Try a furnished courtyard").click();
  await button(page, "Keep changes").click();
  await expect(page.getByText("Revision 1")).toBeVisible();
  await page.getByLabel("Select object").selectOption({ label: "Neem tree" });
  const scene = page.locator(".scene-viewport");
  const canvas = scene.locator("canvas");
  await expect(canvas).toBeVisible();
  await expect(scene).toHaveAttribute("aria-busy", "false");
  const original = await canvas.evaluateHandle((node) => node);
  for (const width of [390, 980]) {
    await page.setViewportSize({ width, height: width === 390 ? 820 : 1690 });
    await button(page, "Floor plan").click();
    await expect(canvas).toBeHidden();
    await expect(scene).toHaveAttribute("inert", "");
    await page.locator('g[data-item="bed-2"]').click();
    await button(page, "3D").click();
    await expect(canvas).toBeVisible();
    await expect(scene).not.toHaveAttribute("inert");
    expect(await canvas.evaluate((node, first) =>
      node === first && (node as HTMLCanvasElement).getContext("webgl2")?.isContextLost() === false,
      original,
    )).toBe(true);
    await expect(page.getByLabel("Select object")).toHaveValue("bed-2");
    await expect(page.getByText("Revision 1")).toBeVisible();
  }
  await original.dispose();
});
test("phone plan supports dragging, rotation and Hindi review", async ({
  page,
}) => {
  test.setTimeout(60000);
  await page.setViewportSize({ width: 390, height: 820 });
  await page.goto(path);
  await button(page, "Try a furnished courtyard").click();
  await button(page, "Keep changes").click();
  await button(page, "Floor plan").click();
  const bed = page.locator('g[data-item="bed-2"]');
  const box = (await bed.boundingBox())!;
  const x = box.x + box.width / 2,
    y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 38, y, { steps: 4 });
  await page.mouse.up();
  await expect(page.getByLabel("Position")).toContainText("-0.50");
  await button(page, "Rotate 90°").click();
  await expect(page.getByLabel("Position")).toContainText("90°");
  await page.locator("header [role=combobox]").click();
  await page.locator("[role=option][data-lang=hi]").click();
  await expect(button(page, "बदलाव रखें")).toBeInViewport();
  await page.screenshot({ path: "test-results/room-phone.png" });
  await button(page, "बदलाव रखें").click();
  await button(page, "3D").click();
  await expect(page.locator(".scene-viewport")).toHaveAttribute(
    "aria-busy",
    "false",
  );
  await expect(page.locator("canvas")).toBeVisible();
  await page.getByLabel("वस्तु चुनें").selectOption("back-1");
  await button(page, "रसोई का दरवाज़ा").click();
  await expect(page.getByText("रसोई", { exact: true })).toBeVisible({
    timeout: 15000,
  });
  await button(page, "बदलाव रखें").click();
  await expect(page.getByText("संस्करण 3")).toBeVisible();
  await page.screenshot({ path: "test-results/room-view.png" });
});

test("a browser without Web Locks can discard but cannot overwrite a room", async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, "locks", { value: undefined }));
  await page.goto(path);
  await page.getByLabel("Add to room").selectOption("left");
  await button(page, "Keep changes").click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText("Couldn’t save");
  await button(page, "Discard").click();
  await expect(button(page, "Keep changes")).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.getItem("kissa:floor-plan:v1"))).toBeNull();
});
