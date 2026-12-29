import { expect, test } from "@playwright/test";

test("studio plan travels into a new place on a phone without sample memories", async ({
  page,
}, info) => {
  test.setTimeout(90000);
  await page.setViewportSize({ width: 390, height: 844 });
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await page.goto("/login");
  await page.getByLabel("Email address").fill("practice@example.invalid");
  await button("Send code").click();
  await page.getByLabel("Email code").fill("123456");
  await button("Verify code").click();
  await page.getByLabel("Display name").fill("Riya");
  await button("Continue").click();
  await expect(page.getByRole("heading", { name: "My places" })).toBeVisible();
  await page.goto("/demo");
  await button("Sample courtyard").click();
  await button("Continue with family · layout only").click();
  await page.getByRole("link", { name: "Create a place" }).click();
  await page.getByLabel("Place name").fill("Summer house");
  await button("Create a place").click();
  await button("Preview studio plan").click();
  await expect(button("Walk preview")).toBeVisible();
  await button("Keep changes").click();
  await expect(button("Walk through home")).toBeVisible();
  await button("Forget studio plan").click();
  await button("Edit house manually").click();
  await page.getByLabel("Select object").selectOption("neem-1");
  await button("Open memories").click();
  await expect(page.getByText("No stories for this object yet.")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
    .toBeLessThanOrEqual(390);
  if (process.env.KISSA_CAPTURE)
    await page.screenshot({
      path: info.outputPath("family-phone.png"),
      fullPage: true,
    });
});
