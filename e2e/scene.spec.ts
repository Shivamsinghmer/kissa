import { test, expect, type Page } from "@playwright/test";
import { PerspectiveCamera, Vector3 } from "three";

const oldHistory = [
  [],
  ["floor"],
  ["floor", "back", "left", "right"],
  ["floor", "back", "left", "right", "neem", "charpai", "charpai"],
  ["floor", "back", "left", "right", "neem", "charpai", "charpai", "radio"],
];

async function saved(page: Page) {
  return page.evaluate(() =>
    JSON.parse(localStorage.getItem("kissa:demo:v2") ?? "[]"),
  );
}

test.use({ hasTouch: true });
for (const width of [390, 1280]) {
  test("select, preview and undo by identity at " + width, async ({ page }) => {
    test.setTimeout(60000);
    const height = 820;
    await page.setViewportSize({ width, height });
    await page.addInitScript((steps) => {
      if (!sessionStorage.getItem("seeded")) {
        localStorage.setItem("kissa:demo:v1", JSON.stringify(steps));
        sessionStorage.setItem("seeded", "1");
      }
    }, oldHistory);
    await page.goto("/");
    const picker = page.getByRole("combobox", { name: "Objects" });
    await expect(picker).toBeVisible();
    const initial = await saved(page);
    expect(initial.at(-1)).toHaveLength(8);
    expect(
      await page.evaluate(() => localStorage.getItem("kissa:demo:v1")),
    ).toBeNull();
    const camera = new PerspectiveCamera(36, width / height);
    camera.position
      .set(9, 9, 13)
      .multiplyScalar(Math.max(1, (0.94 * height) / width));
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
    const point = (x: number, y: number, z: number): [number, number] => {
      const p = new Vector3(x, y, z).project(camera);
      return [((1 + p.x) * width) / 2, ((1 - p.y) * height) / 2];
    };
    const tap = (x: number, y: number) =>
      width === 390 ? page.touchscreen.tap(x, y) : page.mouse.click(x, y);
    const first = point(-1.5, 0.53, 0);
    const second = point(-1.5, 0.53, 1.75);
    await expect(page.locator("canvas")).toBeVisible();
    await expect(async () => {
      await tap(...first);
      await expect(picker).toHaveValue("bed-1", { timeout: 500 });
    }).toPass({ timeout: 12000 });
    await tap(...second);
    await expect(picker).toHaveValue("bed-2");
    await page.getByTitle("Reset view").click();
    await page.getByLabel("Language").selectOption("hi");
    await expect(page.getByRole("combobox", { name: "वस्तुएँ" })).toHaveValue(
      "bed-2",
    );
    await page.getByLabel("Language").selectOption("en");
    const right = page.getByRole("button", { name: "Move right 25 cm" });
    await right.click();
    await expect(page.getByLabel("Position")).toContainText("-1.25");
    await page.screenshot({
      animations: "disabled",
      path: "test-results/day1-" + width + ".png",
    });
    expect(await saved(page)).toEqual(initial);
    await page.getByRole("button", { name: "Discard" }).click();
    await expect(page.getByLabel("Position")).toContainText("-1.50");
    expect(await saved(page)).toEqual(initial);
    await tap(...point(1, 0, 1.8));
    await expect(picker).toHaveValue("");
    await picker.focus();
    await picker.press("End");
    await picker.press("ArrowUp");
    await expect(picker).toHaveValue("bed-2");
    await right.click();
    await page.getByRole("button", { name: "Keep changes" }).click();
    await expect(right).toBeVisible();
    const moved = await saved(page);
    expect(moved.at(-1)).toEqual(
      initial
        .at(-1)
        .map((o: { id: string }) =>
          o.id === "bed-2" ? { ...o, x: -1.25 } : o,
        ),
    );
    await right.click();
    await page.reload();
    await expect(picker).toBeVisible();
    expect(await saved(page)).toEqual(moved);
    await picker.selectOption("bed-2");
    await expect(page.getByLabel("Position")).toContainText("-1.25");
    await page.getByTitle("Undo").click();
    await expect(picker).toHaveValue("bed-2");
    await expect(page.getByLabel("Position")).toContainText("-1.50");
    expect(await saved(page)).toEqual(initial);
    await expect(page.locator("canvas")).toBeVisible();
    await page.mouse.move(...first);
    await page.mouse.down();
    await page.mouse.move(first[0] + 50, first[1] + 20, { steps: 5 });
    await page.mouse.move(...first, { steps: 5 });
    await page.mouse.up();
    await expect(picker).toHaveValue("bed-2");
    await page.getByTitle("Undo").click();
    await page.getByTitle("Undo").click();
    await expect(picker).toHaveValue("");
  });
}

test("studio styling leaves other pages and nested panels alone", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator(".studio-composer")).toBeVisible();
  const positions = await page.evaluate(() => {
    const studio = document.querySelector(".kissa-studio")!;
    return [document.body, studio].flatMap((parent) => {
      const panel = document.createElement("div");
      panel.innerHTML =
        "<main><header><h1>Title</h1></header><section><aside><details open><form><button>Save</button></form></details></aside></section></main>";
      parent.append(panel);
      return Array.from(
        panel.querySelectorAll("*"),
        (el) => getComputedStyle(el).position,
      );
    });
  });
  expect(new Set(positions)).toEqual(new Set(["static"]));
});
