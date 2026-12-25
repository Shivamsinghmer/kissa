import { test, expect } from "@playwright/test";

// The room draws with a software renderer in CI, which is far slower than a
// phone; give the first paint room to finish before failing the test.
test.describe.configure({ timeout: 90_000 });

// The product changed: the room opens with voices on it, so these tests check
// the room, the people strip and the memory flow rather than an empty prompt.
for (const width of [390, 1280])
  test("room " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 820 });
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto("/");
    await expect(page.getByText("Local demo")).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Our aangan" }),
    ).toBeVisible();
    await expect(page.locator("canvas")).toBeVisible();

    const nani = page.getByRole("button", { name: /Nani/ });
    await expect(nani).toBeVisible();
    await nani.click();
    await expect(nani).toHaveAttribute("aria-pressed", "true");
    await nani.click();

    const play = page.getByTitle("Play the room");
    await play.click();
    await expect(play).toHaveAttribute("aria-pressed", "true");
    await play.click();

    await page.getByText("तीन दीवारें").click();
    await page.getByRole("button", { name: "Preview" }).click();
    await page.getByText("Discard").click();

    await page.getByLabel("Language").selectOption("hi");
    await expect(page.getByTitle("वापस लें")).toBeVisible();
    expect(errors).toEqual([]);
  });

test("a memory added here stays in this browser", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Add a memory" }).click();
  await page
    .getByLabel("Describe a detail")
    .fill("यहाँ चारपाई पर दादा जी सोते थे");
  await page.getByRole("button", { name: "Save memory" }).click();
  // The memory becomes a person in the strip, and the card speaks it back.
  await expect(
    page.getByRole("button", { name: /^You this browser/ }),
  ).toBeVisible();
  await expect(page.locator(".voice-card .original")).toHaveText(
    "यहाँ चारपाई पर दादा जी सोते थे",
  );
});
