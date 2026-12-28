import { test, expect } from "@playwright/test";
test("Hindi home → review → bedroom and radio memories → return", async ({
  page,
}) => {
  test.setTimeout(100000);
  const errors: string[] = [];
  page.on("pageerror", (err) => errors.push(err.message));
  const btn = (name: string) => page.getByRole("button", { name, exact: true });
  await page.goto("/room/demo-home");
  await page.getByText("Describe your home", { exact: true }).click();
  await btn("Try a Hindi example").click();
  await btn("Preview description").click();
  await expect(btn("Walk preview")).toBeVisible();
  await expect(page.getByLabel("Room memories")).toHaveCount(0);
  await btn("Keep changes").click();
  await expect(btn("Walk through home")).toBeVisible();
  const rooms = page.getByLabel("Room memories");
  await rooms.selectOption("floor1-right-bedroom-wardrobe");
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("Bedroom");
  await btn("Ask the family").click();
  await expect(dialog.locator("textarea")).not.toHaveValue("");
  await dialog.locator("textarea").fill("Where were the letters kept?");
  await dialog.locator('button[type="submit"]').click();
  await expect(
    dialog.getByRole("heading", { name: "Where were the letters kept?" }),
  ).toBeVisible();
  await btn("Answer").click();
  await dialog.locator("textarea").fill("In the green box.");
  await dialog.locator('button[type="submit"]').click();
  await expect(
    dialog.getByRole("article").getByText("In the green box."),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  const select = page.getByLabel("Select object");
  await select.selectOption("radio-1");
  await btn("Open memories").click();
  await btn("Add a story").click();
  await dialog
    .locator("textarea")
    .fill("We listened to the cricket final together.");
  await dialog.locator('button[type="submit"]').click();
  await expect(
    dialog.getByRole("article").getByText("We listened to the cricket final together.", {exact:true}),
  ).toBeVisible();
  await expect(dialog.locator("textarea")).toHaveCount(0);
  await page.reload();
  await rooms.selectOption("floor1-back-living-5");
  await expect(
    dialog.getByText("No stories for this object yet."),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await select.selectOption("radio-1");
  await btn("Open memories").click();
  await expect(
    dialog.getByRole("article").getByText("We listened to the cricket final together.", {exact:true}),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await btn("Walk through home").click();
  await expect(btn("Room")).toBeVisible();
  await page
    .getByRole("combobox", { name: "Walk to" })
    .selectOption("right-bedroom-wardrobe");
  await btn("Open memories").click({ timeout: 40000 });
  await expect(dialog.getByText("In the green box.")).toBeVisible();
  await page.keyboard.press("Escape");
  await btn("Search this home").click();
  await page.getByLabel("Search memories").fill("cricket");
  await btn("Search stories").click();
  await btn("Open matching memory").click();
  await expect(
    dialog.getByRole("article").getByText("We listened to the cricket final together.", {exact:true}),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  expect(errors).toEqual([]);
  await expect(btn("Walk through home")).toBeVisible();
});
