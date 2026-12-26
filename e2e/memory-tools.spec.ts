import { expect, test } from "@playwright/test";

test("review a sample, correct it, then explicitly save it on a phone", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const posts: string[] = [];
  page.on("request", (r) => {
    if (r.method() === "POST" && r.url().includes("story-tools"))
      posts.push(r.url());
  });
  await page.goto("/demo");
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await page.getByRole("button", { name: "Sample courtyard" }).click();
  await button("Add a memory").click();
  await button("Story tools").press("Space");
  await expect(page.getByTitle("Play the room")).toHaveAttribute(
    "aria-pressed",
    "false",
  );
  await expect(page.getByText(/Sample mode/)).toBeVisible();
  expect(
    await page
      .locator(".sheet")
      .evaluate((el) => el.scrollWidth <= el.clientWidth),
  ).toBe(true);
  await button("Try sample").hover();
  await expect(button("Try sample")).toHaveCSS(
    "background-color",
    "rgb(21, 53, 47)",
  );
  await page
    .locator(".sheet")
    .screenshot({ path: "test-results/story-tools-phone.png" });
  for (const tool of ["Dictate", "Interview", "Read a note"]) {
    await button(tool).click();
    await button("Try sample").click();
    await expect(page.getByLabel("Review before saving")).not.toHaveValue("");
  }
  await expect(page.getByLabel("Describe a detail")).toHaveValue("");
  await page.getByLabel("Review before saving").fill("Roast the cumin first.");
  await button("Use as draft").click();
  await expect(page.getByLabel("Describe a detail")).toHaveValue(
    "Roast the cumin first.",
  );
  await button("Save memory").click();
  await expect(page.locator(".voice-card .original")).toHaveText(
    "Roast the cumin first.",
  );
  expect(posts).toEqual([]);
});

test("listen to an example, import a question and find the radio", async ({
  page,
}) => {
  await page.goto("/demo");
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await page.getByRole("button", { name: "Sample courtyard" }).click();
  await button("Add a memory").click();
  await button("Story tools").click();
  await button("Dub a clip").click();
  await button("Try sample").click();
  await expect(page.locator(".sheet audio")).toHaveAttribute(
    "src",
    "/demo/nani-neem.wav",
  );
  await button("Follow up").click();
  await page.getByText("Prepare a call with Indus Cowork").click();
  const download = page.waitForEvent("download");
  await page.getByText("Download private brief").click();
  expect((await download).suggestedFilename()).toBe("kissa-brief.txt");
  await page.getByLabel("Cowork reply").fill('{"story":99,"question":"Who?"}');
  await button("Read reply").click();
  await expect(page.getByText(/Check the story number/)).toBeVisible();
  await page
    .getByLabel("Cowork reply")
    .fill(
      '{"story":3,"question":"What do you remember about the evening you heard the news?"}',
    );
  await button("Read reply").click();
  await expect(
    page.getByText(
      "What do you remember about the evening you heard the news?",
      { exact: true },
    ),
  ).toBeVisible();
  await expect(button("Visit radio-1")).toBeVisible();
  await button("Find a story").click();
  await page.getByLabel("Search memories").fill("radio");
  await button("Search stories").click();
  await button("Visit radio-1").click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.locator(".voice-card .original")).toBeVisible();
});
