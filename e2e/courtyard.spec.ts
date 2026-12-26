import { test, expect } from "@playwright/test";
for (const width of [390, 1280])
  test("courtyard " + width, async ({ page }) => {
    // Hosted Chrome redraws the WebGL scene on CPU after each accepted edit.
    if (process.env.CI) test.setTimeout(90_000);
    await page.setViewportSize({ width, height: 820 });
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto("/demo");
    await expect(page.getByText("Local demo")).toBeVisible();
    await expect(page.getByText("Host sign in")).toHaveCount(0);
    await expect(page.locator("canvas")).toBeVisible();
    await page.getByRole("button", { name: "Examples", exact: true }).click();
    await page.getByText("Ek bada aangan tha").click();
    const preview = page.getByRole("button", { name: "Preview" });
    await preview.click();
    await page.getByText("Discard").click();
    await expect(page.getByRole("heading")).toBeVisible();
    for (const label of [
      "Ek bada aangan tha",
      "तीन दीवारें",
      "Neem + two charpais",
      "Radio",
    ]) {
      await page.getByRole("button", { name: label, exact: true }).click();
      await preview.click();
      await page.getByText("Keep changes").click();
    }
    await page.getByTitle("Undo").click();
    await page.getByTitle("Reset view").click();
    await page.getByLabel("Language").selectOption("hi");
    await expect(page.getByTitle("वापस लें")).toBeVisible();
    expect(errors).toEqual([]);
  });
test("reload restores only accepted changes and remembers undo", async ({
  page,
}) => {
  await page.goto("/demo");
  await page.getByRole("button", { name: "Examples", exact: true }).click();
  await page.getByText("Ek bada aangan tha").click();
  const preview = page.getByRole("button", { name: "Preview" });
  await preview.click();
  await page.getByText("Keep changes").click();
  await page.getByRole("button", { name: "Radio", exact: true }).click();
  await preview.click();
  await expect(page.getByText("Discard")).toBeVisible();
  await page.reload();
  await expect(page.getByText("Saved in this browser")).toBeVisible();
  await page.getByRole("button", { name: "Examples", exact: true }).click();
  await page.getByRole("button", { name: "Radio", exact: true }).click();
  await preview.click();
  await page.getByText("Discard").click();
  await page.getByTitle("Undo").click();
  await page.reload();
  await expect(page.getByRole("heading")).toBeVisible();
  await expect(page.getByTitle("Undo")).toBeDisabled();
});
