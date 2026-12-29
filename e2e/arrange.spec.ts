import { test, expect } from "@playwright/test";

test("a family can drag furniture, swap rooms and undo one approved layout", async ({
  page,
}) => {
  test.setTimeout(180000);
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  const press = (name: string) => button(name).click({ timeout: 12000 });
  await page.goto("/login");
  await page.getByLabel("Email address").fill("rearrange@example.invalid");
  await press("Send code");
  await page.getByLabel("Email code").fill("123456");
  await press("Verify code");
  await page.getByLabel("Display name").fill("Guest");
  await press("Continue");
  await page.getByRole("link", { name: "Create a place" }).click();
  await page.getByLabel("Place name").fill("Test garden");
  await press("Create a place");
  await press("Skip interview");
  await page
    .getByLabel("What do you remember?")
    .fill(
      "Bedroom on the left, kitchen on the right, a radio. Upstairs a bathroom and a bedroom.",
    );
  await press("Show me a preview");
  await press("Keep changes");
  await expect(page.getByLabel("Add a room", { exact: true })).toBeVisible();
  await press("Floor plan");
  const plan = page.locator('svg[aria-label="Floor plan"]');
  const bed = plan.locator('[data-piece="Quilted bed"]');
  await expect(bed).toBeVisible();
  async function drag(selector: string, x: number, z: number, touch = false) {
    const token = plan.locator(selector);
    const box = (await token.boundingBox())!;
    const end = await plan.evaluate(
      (svg, [x, z]) => {
        const p = new DOMPoint(x, z).matrixTransform(
          (svg as SVGSVGElement).getScreenCTM()!,
        );
        return { x: p.x, y: p.y };
      },
      [x, z],
    );
    const start = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    if (touch) {
      const c = await page.context().newCDPSession(page);
      await c.send("Input.dispatchTouchEvent", {
        type: "touchStart",
        touchPoints: [start],
      });
      await c.send("Input.dispatchTouchEvent", {
        type: "touchMove",
        touchPoints: [end],
      });
      await c.send("Input.dispatchTouchEvent", {
        type: "touchEnd",
        touchPoints: [],
      });
      await c.detach();
    } else {
      await page.mouse.move(start.x, start.y);
      await page.mouse.down();
      await page.mouse.move(end.x, end.y, { steps: 6 });
      await page.mouse.up();
    }
  }

  await drag('[data-piece="Quilted bed"]', -6, 2);
  await expect(page.getByText(/Not enough space/)).toBeVisible();
  await expect(button("Keep changes")).toHaveCount(0);
  await drag('[data-piece="Quilted bed"]', -6, 0.25);
  await expect(bed).toHaveAttribute("transform", "translate(-6 0.25)");
  await drag('[data-item="wing-left"]', 6, 0);
  await expect(bed).toHaveAttribute("transform", "translate(6 0.25)");
  await page.setViewportSize({ width: 390, height: 844 });
  await drag('[data-piece="Radio"]', 1, 1, true);
  await expect(plan.locator('[data-piece="Radio"]')).toHaveAttribute(
    "transform",
    "translate(1 1)",
  );
  await expect
    .poll(() => page.evaluate(() => document.body.scrollWidth))
    .toBe(390);
  await press("Upper floor");
  await expect(plan.locator('[data-piece="Quilted bed"]')).toBeVisible();
  await press("Ground floor");
  await press("3D");
  await press("Keep changes");
  await expect(page.getByLabel("Add a room", { exact: true })).toBeVisible();
  await page.reload();
  await press("Floor plan");
  await expect(bed).toHaveAttribute("transform", "translate(6 0.25)");
  await press("Undo last change");
  await expect(bed).toHaveAttribute("transform", /translate\(-6.22/);
});
