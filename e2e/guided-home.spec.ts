import { expect, test } from "@playwright/test";

test("a family member can build, find a memory and revisit it without manual editing", async ({
  page,
}) => {
  test.setTimeout(120000);
  await page.setViewportSize({ width: 390, height: 844 });
  const press = (name: string) =>
    page.getByRole("button", { name, exact: true }).click({ timeout: 15000 });
  await page.goto("/login");
  await page.getByLabel("Email address").fill("summer@example.invalid");
  await press("Send code");
  await page.getByLabel("Email code").fill("123456");
  await press("Verify code");
  await page.getByLabel("Display name").fill("Nani");
  await press("Continue");
  await page.getByRole("link", { name: "Create a place" }).click();
  await page.getByLabel("Place name").fill("A summer home");
  await press("Create a place");
  await expect(
    page.getByRole("heading", { name: "Where was your home?" }),
  ).toBeVisible();
  await expect(page.getByLabel("Add to room")).toHaveCount(0);
  await expect
    .poll(() => page.evaluate(() => document.body.scrollWidth))
    .toBe(390);
  await press("City");
  await page
    .getByLabel("What do you remember?")
    .fill("A neem tree in the courtyard");
  await press("Show me a preview");
  await expect(page.getByText(/Does this look right/)).toBeVisible();
  await press("Keep it as before");
  await expect(page.getByLabel("What do you remember?")).toHaveValue(
    "A neem tree in the courtyard",
  );
  await expect(
    page.getByRole("button", { name: "City", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await press("Show me a preview");
  await press("Keep changes");
  await press("Hear or share a memory");
  await press("Neem tree");
  await press("Add a story");
  await page.getByLabel("Your story").fill("Summer shade");
  await press("Save");
  await expect(page.getByText("Summer shade", { exact: true })).toBeVisible();
  const key = await page
    .locator('[id^="memory-story-"]')
    .first()
    .getAttribute("id");
  await page.keyboard.press("Escape");
  const home = page.url();
  await page.goto("/dashboard");
  await page.goto(
    home + "#memory=neem-1&story=" + key!.slice("memory-story-".length),
  );
  await expect(page.getByText("Summer shade", { exact: true })).toBeVisible();
  await expect(page).toHaveURL(home);
  await page.keyboard.press("Escape");
  await press("Walk through home");
  await press("Visit a room");
  await expect(
    page.getByRole("dialog").getByRole("button", { name: /Kitchen/ }),
  ).toBeVisible();
  await press("Close");
  await press("Next room · Kitchen · left");
  await press("Back to home");
  await press("Edit house manually");
  await expect(page.getByLabel("Add to room")).toBeVisible();
  await press("Back to guided view");
  await expect
    .poll(() => page.evaluate(() => document.body.scrollWidth))
    .toBe(390);
});
