import { test, expect } from "@playwright/test";

test("open hall survives manual mode and a host can cancel or confirm deleting this place", async ({
  page,
}) => {
  test.setTimeout(90000);
  const press = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  await page.goto("/login");
  await page.getByLabel("Email address").fill("mandir@example.invalid");
  await press("Send code");
  await page.getByLabel("Email code").fill("123456");
  await press("Verify code");
  await page.getByLabel("Display name").fill("Guest");
  await press("Continue");
  await page.getByRole("link", { name: "Create a place" }).click();
  await page.getByLabel("Place name").fill("Our home");
  await press("Create a place");

  await press("Skip interview");
  await page
    .getByLabel("What do you remember?")
    .fill(
      "As we go inside our entrance, there is a huge rectangular shape hall. And as we go in it, there is a empty space from where the right side, there is a kitchen and in the left of that empty space there is a bathroom.",
    );
  await press("Show me a preview");
  await expect(page.getByText("Entrance hall → Open space")).toBeVisible();
  await press("Keep changes");
  await expect(
    page.getByRole("button", { name: "Share a private link" }),
  ).toBeVisible();
  await page.reload();
  await press("Edit house manually");
  await expect(
    page.getByText("Left · Bathroom / Right · Kitchen", { exact: true }),
  ).toBeVisible();
  await expect(page.getByLabel("Delete a room", { exact: true })).toBeVisible();
  await press("Floor plan");
  await expect(
    page.locator("svg text").filter({ hasText: "Entrance hall" }),
  ).toBeVisible();
  await press("My places");
  await press("Delete place");
  await press("Keep this place");
  await expect(page.locator("dialog")).toHaveCount(0);
  const homeLink = page.getByRole("link", { name: /Our home/ });
  await expect(homeLink).toBeVisible();
  await press("Delete place");
  await press("Delete permanently");
  await expect(page.locator("dialog")).toHaveCount(0);
  await expect(homeLink).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole("heading", { name: "My places" })).toBeVisible();
  await expect(homeLink).toHaveCount(0);
});
