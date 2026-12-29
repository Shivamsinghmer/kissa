import { test, expect } from "@playwright/test";
import samples from "../lib/samples.json";
import strings from "../messages/studio/indic.json";
test("build, keep, climb, use the upper bed, descend and undo", async ({
  page,
}) => {
  test.setTimeout(process.env.CI ? 260000 : 160000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/demo");
  const btn = (name: string) => page.getByRole("button", { name, exact: true });
  const walk = page.getByLabel("Walk to", { exact: true });
  await btn("Explore village").click();
  await btn("Build house").click();
  await page.getByLabel("Storeys").selectOption("2");
  await page.getByLabel("Left wing").selectOption("kitchen");
  await btn("Ground floor").click();
  await expect(page.getByLabel("Rear wing")).toHaveValue("living");
  await btn("Upstairs").click();
  await expect(page.getByLabel("Rear wing")).toHaveValue("bedroom");
  await btn("Discard").click();
  await expect(btn("Go upstairs")).toHaveCount(0);
  await btn("Build house").click();
  await page
    .getByLabel("Describe your house")
    .fill("Two storey house, upstairs bedroom at the back");
  await btn("Preview description").click();
  await expect(page.getByLabel("Storeys")).toHaveValue("2");
  await btn("Keep house").click();
  await page.reload();
  await btn("Explore village").click();
  await expect(btn("Go upstairs")).toBeVisible();
  await page.waitForTimeout(2200);
  await page.screenshot({ path: test.info().outputPath("exterior.jpg") });
  await btn("Go upstairs").click();
  await expect(btn("Go downstairs")).toBeVisible({ timeout: 40000 });
  await expect(
    walk.locator('option[value="upper-back-bedroom-5"]'),
  ).toHaveCount(1);
  await btn("Map").click();
  await page.waitForTimeout(900);
  await page.screenshot({ path: test.info().outputPath("gallery.jpg") });
  await walk.selectOption("upper-back-bedroom-5");
  await expect(page.getByLabel("Your reply")).toBeVisible({ timeout: 40000 });
  await page.waitForTimeout(1100);
  await page.screenshot({ path: test.info().outputPath("room.jpg") });
  await btn("Close conversation").click();
  await btn("Go downstairs").click();
  await expect(btn("Go upstairs")).toBeVisible({ timeout: 45000 });
  await btn("Undo house").click();
  await expect(btn("Go upstairs")).toHaveCount(0);
  expect(errors).toEqual([]);
});
test("choose a story language and separate captions, then preview a local upstairs command", async ({
  page,
}) => {
  // The language sweep, reload and two screenshots share one test deadline.
  test.setTimeout(process.env.CI ? 120_000 : 55_000);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/demo");
  const select = page.getByLabel("Language", { exact: true });
  await expect(select.locator("option")).toHaveCount(23);
  for (const [code, translation] of Object.entries(strings)) {
    await select.selectOption(code);
    await expect(page.getByRole("heading")).toHaveText(translation.title);
    await expect(
      page.getByRole("button", { name: translation.village, exact: true }),
    ).toBeInViewport();
  }
  await select.selectOption("ta");
  const captions = page.getByLabel("இதில் தலைப்புகளைப் படிக்கவும்");
  await captions.selectOption("ur");
  await page.getByRole("button", { name: "Examples", exact: true }).click();
  await page.getByText(samples.ta[0], { exact: true }).click();
  await page.getByLabel("Translate memory").click();
  await expect(page.getByText(samples.ur[0], { exact: true })).toBeVisible();
  await expect(page.getByRole("textbox")).toHaveValue(samples.ta[0]);
  await page.screenshot({ path: test.info().outputPath("languages.jpg") });
  await page.reload();
  await expect(select).toHaveValue("ta");
  await expect(captions).toHaveValue("ur");
  await page.getByRole("button", { name: "Examples", exact: true }).click();
  await page.getByText(samples.ta[2], { exact: true }).click();
  await page
    .getByRole("button", { name: strings.ta.preview, exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: strings.ta.upper, exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.waitForTimeout(1500);
  await page.screenshot({ path: test.info().outputPath("builder.jpg") });
});
