import { expect, test } from "@playwright/test";

test("Listen reads the current place name, cancels stale playback and never uses a remote name voice", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const calls: string[] = [];
    // A native utterance rejects synthetic voice objects, so mock both halves.
    Object.assign(window, {
      calls,
      SpeechSynthesisUtterance: class {
        constructor(public text: string) {}
      },
    });
    Object.defineProperty(window, "speechSynthesis", {
      value: {
        getVoices: () => [
          { lang: "en-IN", localService: false },
          { lang: "en-GB", localService: true },
        ],
        speak: (line: SpeechSynthesisUtterance) =>
          calls.push(line.lang + "/" + line.text),
        cancel: () => calls.push("cancel"),
      },
    });
  });
  const press = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  const calls = () => page.evaluate(() => Reflect.get(window, "calls"));
  await page.goto("/login");
  await page.getByLabel("Email address").fill("family@example.invalid");
  await press("Send code");
  await page.getByLabel("Email code").fill("123456");
  await press("Verify code");
  await page.getByLabel("Display name").fill("Asha");
  await press("Continue");
  await page.getByRole("link", { name: "Create a place" }).click();
  const field = page.getByLabel("Place name");
  await press("Listen");
  expect(await calls()).toEqual([
    "en-IN/Give it a name your family will recognise.",
  ]);
  await field.fill("  Blue Gate  ");
  await press("Listen · Place name");
  await field.fill("Mango Lane");
  await press("Listen · Place name");
  expect(await calls()).toEqual([
    "en-IN/Give it a name your family will recognise.",
    "cancel",
    "en-GB/Blue Gate",
    "cancel",
    "en-GB/Mango Lane",
  ]);
  await field.clear();
  await expect(
    page.getByRole("button", { name: "Listen", exact: true }),
  ).toBeVisible();
  await page.evaluate(() => {
    window.speechSynthesis.getVoices = () => [];
  });
  await field.fill("A different home");
  await press("Listen · Place name");
  await expect(page.getByRole("status")).toContainText("isn’t available");
  expect((await calls()).at(-1)).toBe("cancel");
});
