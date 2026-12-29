import { test, expect } from "@playwright/test";

test("a mandir loads the puja model and stays in its wing after reload", async ({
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
  await press("Village");
  await press("4");
  await press("1");
  const model = page.waitForResponse((r) =>
    r.url().endsWith("/models/rooms/puja.glb"),
  );
  await page.getByLabel("Your answer").fill("Mandir on the right");
  await press("Next question");
  expect((await model).ok()).toBe(true);
  await press("Preview now");
  await press("Keep changes");
  await press("Ask Mithu");
  const helper = page.getByRole("dialog");
  await helper
    .getByLabel("Your change and story")
    .fill("In the 2nd floor, add Pooja room also.");
  await helper.getByRole("checkbox").check();
  await press("Review suggestion");
  await expect(
    helper.getByText("Upstairs · Puja room", { exact: true }),
  ).toBeVisible();
  await press("Deny");
  await press("Close");
  await expect(page.getByLabel("Add a room", { exact: true })).toBeVisible();
  await page.reload();
  await expect(
    page.getByText("Right · Puja room", { exact: true }),
  ).toBeVisible();
  await press("Floor plan");
  const move = page.getByLabel("Move a room or object");
  await expect(move).toBeVisible();
  await expect(
    move.locator("option").filter({ hasText: /Puja room/ }),
  ).toHaveCount(1);
  const remove = page.getByLabel("Delete a room", { exact: true });
  await remove.selectOption("right");
  await expect(
    page.getByText(/Delete this room.*Ground floor · Right · Puja room/),
  ).toBeVisible();
  await press("Cancel deletion");
  await expect(
    move.locator("option").filter({ hasText: /Puja room/ }),
  ).toHaveCount(1);
  await remove.selectOption("right");
  await press("Share preview across tabs");
  await press("Compare with saved room");
  await expect(
    page.getByRole("button", { name: "Delete room", exact: true }),
  ).toHaveCount(0);
  await press("View preview");
  await press("Delete room");
  await expect(remove).toHaveCount(0);
  await page.reload();
  await expect(page.getByLabel("Add a room", { exact: true })).toBeVisible();
  await expect(remove).toHaveCount(0);
  await press("Undo last change");
  await expect(
    page.getByText("Right · Puja room", { exact: true }),
  ).toBeVisible();
  await press("Ask Mithu");
  await page.getByLabel("Your change and story").fill("Delete the puja room");
  await press("Review suggestion");
  await expect(
    page.getByText(/Delete this room.*Ground floor · Right · Puja room/),
  ).toBeVisible();
  await press("Cancel deletion");
});

test("Mithu interviews one floor at a time, then saves a story only on its approved kite", async ({
  page,
}) => {
  test.setTimeout(120000);
  const press = (name: string) =>
    page.getByRole("button", { name, exact: true }).click({ timeout: 10000 });
  await page.setViewportSize({ width: 1334, height: 882 });
  const requests: string[] = [];
  page.on("request", (r) => {
    if (r.url().endsWith("/guide")) requests.push(r.method());
  });
  await page.addInitScript(() => {
    Object.defineProperty(speechSynthesis, "speak", {
      value: (utterance: SpeechSynthesisUtterance) => {
        document.body.dataset.prompt = utterance.text;
        document.body.dataset.voice = [utterance.rate, utterance.pitch]
          .map((value) => value.toFixed(2))
          .join("/");
        utterance.dispatchEvent(new Event("start"));
      },
    });
  });
  await page.goto("/login");
  await page.getByLabel("Email address").fill("interview@example.invalid");
  await press("Send code");
  await page.getByLabel("Email code").fill("123456");
  await press("Verify code");
  await page.getByLabel("Display name").fill("Guest");
  await press("Continue");
  await page.getByRole("link", { name: "Create a place" }).click();
  await page.getByLabel("Place name").fill("The kite house");
  await press("Create a place");
  await expect(
    page.getByRole("heading", { name: "Where was your home?" }),
  ).toBeVisible();
  await press("Hear Mithu’s question");
  await expect(page.locator("body")).toHaveAttribute("data-voice", "1.15/1.42");
  await expect(page.locator("body")).toHaveAttribute(
    "data-prompt",
    "Where was your home?",
  );
  await expect(page.locator('svg[data-mood="talking"]')).toBeVisible();
  await press("Stop Mithu");
  await press("Village");
  await press("5");
  await expect(page.getByRole("heading", { name: /5 of you/ })).toBeVisible();
  await press("3");
  const answer = page.getByLabel("Your answer");
  await answer.fill("Kitchen");
  await press("Next question");
  await press("Right");
  await expect(
    page.getByText("Right · Kitchen", { exact: true }),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "Floor plan" })).toBeVisible();
  await expect(page.getByRole("heading", { name: /floor 2/ })).toBeVisible();
  await press("Skip question");
  await expect(page.getByRole("heading", { name: /floor 3/ })).toBeVisible();
  await answer.fill("Storeroom on the left");
  await press("Next question");
  await press("Preview now");
  await expect(
    page.getByText("Right · Kitchen", { exact: true }),
  ).toBeVisible();
  await press("Keep changes");
  await press("Floor 3");
  await expect(
    page.getByText("Left · Storeroom", { exact: true }),
  ).toBeVisible();
  await press("Ground floor");
  await page.setViewportSize({ width: 390, height: 844 });
  await press("Ask Mithu");
  const modal = page.getByRole("dialog");
  await modal
    .getByLabel("Your change and story")
    .fill(
      "Put a kite in the third floor storeroom because we flew it every afternoon.",
    );
  await press("Review suggestion");
  await expect(
    modal.getByText("Floor 3 · Storeroom · Kite", { exact: true }),
  ).toBeVisible();
  await press("Deny");
  await press("Close");
  await expect(
    page.getByRole("button", { name: /Storeroom · Kite/ }),
  ).toHaveCount(0);
  await press("Ask Mithu");
  await modal
    .getByLabel("Your change and story")
    .fill(
      "Put a kite in the third floor storeroom because we flew it every afternoon.",
    );
  await press("Review suggestion");
  // Simulate a lost acknowledgement after the practice story was written.
  await page.evaluate(() => {
    const write = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      write.call(this, key, value);
      if (key.startsWith("kissa:memories:")) {
        Storage.prototype.setItem = write;
        throw new Error("Test acknowledgement lost");
      }
    };
  });
  await press("Approve");
  await expect(modal.getByText(/Retry to confirm the story/)).toBeVisible();
  await press("Retry");
  await expect(
    modal.getByText("we flew it every afternoon.", { exact: true }),
  ).toBeVisible();
  await expect(page.locator('[data-model="kite"]')).toHaveCount(1, {
    timeout: 20000,
  });
  await modal.getByRole("button", { name: /Close memories/ }).click();
  await press("Floor 3");
  await page.getByLabel("Delete a room", { exact: true }).selectOption("left");
  await expect(
    page.getByText(/Delete this room.*Floor 3.*Storeroom.*Kite/),
  ).toBeVisible();
  await press("Delete room");
  await expect(page.getByText(/This room has a saved story/)).toBeVisible();
  await press("Cancel deletion");
  await page.reload();
  await press("Floor 3 · Storeroom · Kite");
  await expect(
    modal.getByText("we flew it every afternoon.", { exact: true }),
  ).toHaveCount(1);
  expect(requests).toEqual([]);
});
