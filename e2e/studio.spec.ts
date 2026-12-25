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
    await page.goto("/demo");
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
  await page.goto("/demo");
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

// The tests above only prove the parts exist. On a phone the header, the
// people strip and the primary action share a small screen, and the last three
// layout passes shipped with them on top of each other, so measure the boxes.
test("the phone header, strip and action never overlap", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 820 });
  await page.goto("/demo");
  await expect(
    page.getByRole("heading", { name: "Our aangan" }),
  ).toBeVisible();
  const boxes = await page.evaluate(() => {
    const selectors = [
      "header strong",
      ".room-head",
      "header > span",
      "header select",
      ".people",
      ".add-memory",
    ];
    return selectors.map((sel) => {
      const el = document.querySelector(sel);
      const rect = el ? el.getBoundingClientRect() : null;
      return {
        sel,
        present: Boolean(el),
        x: rect ? rect.x : 0,
        y: rect ? rect.y : 0,
        w: rect ? rect.width : 0,
        h: rect ? rect.height : 0,
      };
    });
  });
  for (const box of boxes) expect(box.present, box.sel + " is on the page").toBe(true);
  const overlaps = (a: (typeof boxes)[number], b: (typeof boxes)[number]) =>
    a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  // Every header item is in one row, so no pair of them may share pixels.
  const header = boxes.filter((box) => !box.sel.startsWith(".") || box.sel === ".room-head");
  for (let i = 0; i < header.length; i += 1)
    for (let j = i + 1; j < header.length; j += 1)
      expect(
        overlaps(header[i], header[j]),
        header[i].sel + " overlaps " + header[j].sel,
      ).toBe(false);
  const strip = boxes.find((box) => box.sel === ".people")!;
  const action = boxes.find((box) => box.sel === ".add-memory")!;
  expect(strip.y + strip.h, "the strip clears the primary action").toBeLessThanOrEqual(
    action.y,
  );
});
