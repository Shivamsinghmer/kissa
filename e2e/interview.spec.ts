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
  await page
    .getByLabel("Your change and story")
    .fill("In the 2nd floor, add Pooja room also.");
  await press("Review suggestion");
  await expect(
    helper.getByText("Upstairs · Puja room", { exact: true }),
  ).toBeVisible();
  await press("Deny");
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
  await expect(
    page.getByRole("button", { name: "Undo last change" }),
  ).toBeVisible();
  await expect(remove).toHaveCount(0);
  await page.reload();
  await expect(page.getByLabel("Add a room", { exact: true })).toBeVisible({
    timeout: 15000,
  });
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
  await page
    .getByLabel("Your change and story")
    .fill(
      "Put a kite in the third floor storeroom because we flew it every afternoon.",
    );
  await press("Review suggestion");
  await expect(
    modal.getByText("Floor 3 · Storeroom · Kite", { exact: true }),
  ).toBeVisible();
  await press("Deny");
  await expect(
    page.getByRole("button", { name: /Storeroom · Kite/ }),
  ).toHaveCount(0);
  await press("Ask Mithu");
  await page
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
  await expect(modal).toHaveCount(0);
  await press("Open memories");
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

test("Mithu reviews a courtyard memory, accepts spoken corrections and saves once per game", async ({
  page,
}) => {
  test.setTimeout(90000);
  const press = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  await page.goto("/login");
  await page.getByLabel("Email address").fill("games@example.invalid");
  await press("Send code");
  await page.getByLabel("Email code").fill("123456");
  await press("Verify code");
  await page.getByLabel("Display name").fill("Guest");
  await press("Continue");
  await page.getByRole("link", { name: "Create a place" }).click();
  await page.getByLabel("Place name").fill("Garden house");
  await press("Create a place");
  await press("Skip interview");
  await page
    .getByLabel("What do you remember?")
    .fill("Kitchen, hall and bedroom.");
  await press("Show me a preview");
  await press("Keep changes");
  const bar = page.getByRole("region", { name: "Ask Mithu" });
  const input = bar.getByLabel("Your change and story");
  const dialog = page.getByRole("dialog");
  await input.fill(
    "In the courtyard we play cricket every time in the evening.",
  );
  await input.press("Shift+Enter");
  await expect(dialog).toHaveCount(0);
  await input.press("Enter");
  await expect(dialog.getByText("Cricket bat", { exact: true })).toBeVisible();
  await dialog.getByRole("textbox").fill("Earlier edit");
  await press("Edit request");
  await page.setViewportSize({ width: 390, height: 844 });
  const request =
    "Every evening in the courtyard, we used to play cricket and Gilli Danda.";
  const story = "We played together every evening after school.";
  const clips = [request, story];
  await page.route("**/api/memory", (route) =>
    route.fulfill({ json: { text: clips.shift(), language: "en" } }),
  );
  await page.evaluate(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      const audio = new AudioContext();
      const tone = audio.createOscillator();
      const destination = audio.createMediaStreamDestination();
      tone.connect(destination);
      tone.start();
      return destination.stream;
    };
  });
  await expect(bar.getByRole("checkbox")).toHaveCount(0);
  const dictate = async (surface: typeof bar) => {
    await surface.getByRole("button", { name: "Tap to speak" }).click();
    const stop = surface.getByRole("button", { name: "Tap again to stop" });
    await expect(stop).toBeVisible();
    await page.waitForTimeout(350);
    await stop.click();
  };
  await dictate(bar);
  await expect(input).toHaveValue(request);
  await input.press("Enter");
  await expect(dialog.getByText("Cricket bat + Gilli danda")).toBeVisible();
  await expect(dialog.getByRole("textbox")).toHaveValue(request);
  await dictate(dialog);
  await expect(dialog.getByRole("textbox")).toHaveValue(story);
  const memories = () =>
    page.evaluate(() =>
      Object.entries(localStorage)
        .filter(([key]) => key.startsWith("kissa:memories:"))
        .map(([, value]) =>
          JSON.parse(value).stories.map((s: { text: string }) => s.text),
        ),
    );
  expect(await memories()).toEqual([]);
  await page.evaluate(() => {
    let writes = 0;
    const write = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      write.call(this, key, value);
      if (key.startsWith("kissa:memories:") && ++writes === 2) {
        Storage.prototype.setItem = write;
        throw Error("Lost acknowledgement for second game");
      }
    };
  });
  await press("Approve");
  await press("Retry");
  await expect(dialog).toHaveCount(0);
  await press("Open memories");
  await expect(dialog.getByText(story, { exact: true })).toBeVisible();
  await page.reload();
  await expect(input).toBeVisible();
  expect(await memories()).toEqual([[story], [story]]);
  await input.fill(request);
  await input.press("Enter");
  await expect(dialog.getByText("Attach story to")).toBeVisible();
  await expect(dialog.getByText("Add to the courtyard")).toHaveCount(0);
  await press("Deny");
  expect(await memories()).toEqual([[story], [story]]);
});

test("approach a bat, hear its saved story and use E to interact", async ({
  page,
}) => {
  test.setTimeout(90000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  const press = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  await page.goto("/login");
  await page.getByLabel("Email address").fill("bat@example.invalid");
  await press("Send code");
  await page.getByLabel("Email code").fill("123456");
  await press("Verify code");
  await page.getByLabel("Display name").fill("Guest");
  await press("Continue");
  await page.getByRole("link", { name: "Create a place" }).click();
  await page.getByLabel("Place name").fill("Garden house");
  await press("Create a place");
  await press("Skip interview");
  await page
    .getByLabel("What do you remember?")
    .fill("Kitchen, hall and bedroom.");
  await press("Show me a preview");
  await press("Keep changes");
  const bar = page.getByRole("region", { name: "Ask Mithu" });
  const input = bar.getByLabel("Your change and story");
  const dialog = page.getByRole("dialog");

  await input.fill("Add a kite to the bedroom.");
  await input.press("Enter");
  await expect(dialog).toContainText("Ground · Bedroom · Kite");
  await press("Approve");
  await expect(bar.getByRole("status")).toContainText("Change saved");
  await input.fill("Add one more floor");
  await input.press("Enter");
  await expect(dialog).toContainText("Upper floor");
  await expect(dialog.getByRole("textbox")).toHaveCount(0);
  await press("Approve");
  await expect(
    page.getByRole("button", { name: "Upper floor", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await press("Ground floor");
  const story = "We played cricket in the courtyard after school.";
  await input.fill(story);
  await input.press("Enter");
  await press("Approve");
  await expect(bar.getByRole("status")).toContainText("Change saved");
  await expect(dialog).toHaveCount(0);
  await press("Open memories");
  await expect(dialog.getByText(story, { exact: true })).toBeVisible();
  await dialog.getByRole("button", { name: /Close memories/ }).click();
  await page.evaluate(() => {
    Object.defineProperty(speechSynthesis, "getVoices", {
      value: () => [{ localService: true, lang: "en-IN" }],
    });
    Object.defineProperty(window, "SpeechSynthesisUtterance", {
      value: class {
        constructor(public text: string) {}
      },
    });
    Object.defineProperty(speechSynthesis, "speak", {
      value: (line: SpeechSynthesisUtterance) => {
        document.body.dataset.playing = line.text;
      },
    });
    Object.defineProperty(speechSynthesis, "cancel", {
      value: () => {
        delete document.body.dataset.playing;
      },
    });
  });
  await press("Walk through home");
  await press("Controls");
  await expect(dialog.getByText("Walk forward or back")).toBeVisible();
  await expect(dialog.getByText("Play or stop its saved story")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).not.toBeVisible();
  await press("Visit a room");
  await dialog.getByText("Walk to an object").click();
  await dialog
    .getByRole("button", { name: "Cricket bat", exact: true })
    .click();
  await press("Close conversation");
  const nearby = page.getByRole("region", { name: "Nearby object" });
  await expect(nearby).toContainText("Cricket bat");
  await expect(
    nearby.getByRole("button", { name: /Press E to interact/ }),
  ).toBeVisible();
  await page.keyboard.press("l");
  await expect(page.locator("body")).toHaveAttribute("data-playing", story);
  await page.keyboard.press("l");
  await expect(page.locator("body")).not.toHaveAttribute("data-playing", story);
  await press("Listen to memory");
  await expect(page.locator("body")).toHaveAttribute("data-playing", story);
  await page.keyboard.press("e");
  await expect(
    page.getByRole("button", { name: "Open memories" }),
  ).toBeVisible();
  await expect(page.locator("body")).not.toHaveAttribute("data-playing", story);
  await press("Close conversation");
  await page.setViewportSize({ width: 390, height: 844 });
  await press("Controls");
  await expect(dialog.getByText("Walk forward or back")).not.toBeVisible();
  await expect(dialog.getByText(/Tap an arrow to step/)).toBeVisible();
  await expect(dialog.getByText(/Tap Listen to memory/)).toBeVisible();
  await press("Close controls");
  await nearby.getByRole("button", { name: "Interact", exact:true }).click();
  await press("Open memories");
  await expect(dialog.getByText(story, { exact: true })).toBeVisible();
});

test("Mithu places a dictated Hindi mugga in the visited bathroom and keeps its story", async ({
  page,
}) => {
  test.setTimeout(90000);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  const press = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  await page.goto("/login");
  await page.getByLabel("Email address").fill("models@example.invalid");
  await press("Send code");
  await page.getByLabel("Email code").fill("123456");
  await press("Verify code");
  await page.getByLabel("Display name").fill("Guest");
  await press("Continue");
  await page.getByRole("link", { name: "Create a place" }).click();
  await page.getByLabel("Place name").fill("Garden house");
  await press("Create a place");
  await press("Skip interview");
  await page
    .getByLabel("What do you remember?")
    .fill("Kitchen, bathroom and bedroom.");
  await press("Show me a preview");
  await press("Keep changes");
  const bar = page.getByRole("region", { name: "Ask Mithu" });
  const input = bar.getByLabel("Your change and story");
  const dialog = page.getByRole("dialog");

  await input.fill("Place the mugga here");
  await input.press("Enter");
  await expect(bar.getByText("Where should I put it?")).toBeVisible();
  await bar.getByRole("button", { name: /Bathroom · / }).click();
  await expect(dialog).toContainText("Ground · Bathroom · Water mug");
  await press("Deny");
  const savedLayout = () => page.evaluate(() =>
    localStorage.getItem("kissa:floor-plan:v1:" + location.pathname.split("/").pop())
  );
  const afterDenial = await savedLayout();
  expect(afterDenial).toBeTruthy();
  expect(afterDenial).not.toContain("Water mug");
  await expect(page.locator('[data-model="water-mug"]')).toHaveCount(0);
  if (
    !(await page
      .getByRole("button", { name: "Bathroom", exact: true })
      .isVisible())
  )
    await press("Hear or share a memory");
  await press("Bathroom");
  await dialog.getByRole("button", { name: /Close memories/ }).click();
  const story = "नानी इससे पौधों को पानी देती थीं।";
  const request = "यहाँ मग्गा रखो क्योंकि " + story;
  await page.route("**/api/memory", (route) =>
    route.fulfill({ json: { text: request, language: "hi" } }),
  );
  await page.evaluate(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      const audio = new AudioContext();
      const tone = audio.createOscillator();
      const destination = audio.createMediaStreamDestination();
      tone.connect(destination);
      tone.start();
      return destination.stream;
    };
  });
  await expect(bar.getByRole("checkbox")).toHaveCount(0);
  const dictate = async (surface: typeof bar) => {
    await surface.getByRole("button", { name: "Tap to speak" }).click();
    const stop = surface.getByRole("button", { name: "Tap again to stop" });
    await expect(stop).toBeVisible();
    await page.waitForTimeout(350);
    await stop.click();
  };
  await dictate(bar);

  await expect(input).toHaveValue(request);
  await input.press("Enter");
  await expect(dialog).toContainText("Ground · Bathroom · Water mug");
  await expect(dialog.getByRole("textbox")).toHaveValue(story);
  await press("Approve");
  await expect(bar.getByRole("status")).toContainText("Change saved");
  await page.reload();
  await expect(page.locator('[data-model="water-mug"]')).toHaveCount(1, {
    timeout: 20000,
  });
  await press("Ground · Bathroom · Water mug");
  await expect(dialog.getByText(story, { exact: true })).toHaveCount(1);
});

test("a spoken-style room list gets a single preview and saves both rooms upstairs", async ({page})=>{
  test.setTimeout(90000);
  const press = (name:string)=>page.getByRole("button",{name,exact:true}).click();
  await page.goto("/login");
  await page.getByLabel("Email address").fill("rooms@example.invalid");
  await press("Send code");
  await page.getByLabel("Email code").fill("123456");
  await press("Verify code");
  await page.getByLabel("Display name").fill("Guest");
  await press("Continue");
  await page.getByRole("link",{name:"Create a place"}).click();
  await page.getByLabel("Place name").fill("Two storeys");
  await press("Create a place");
  await press("Skip interview");
  await page.getByLabel("What do you remember?").fill("Two floors. Ground floor open space, kitchen on the left, bathroom at the back, bedroom on the right.");
  await press("Show me a preview");
  await press("Keep changes");
  await press("Upper floor");
  const bar=page.getByRole("region",{name:"Ask Mithu"});
  const input=bar.getByLabel("Your change and story");
  await input.fill("In the upper floor, create a puja room and a store room.");
  await input.press("Enter");
  const review=page.getByRole("dialog");
  await expect(review).toContainText("Puja room");
  await expect(review).toContainText("Storeroom");
  await press("Approve");
  await expect(bar.getByRole("status")).toContainText("Change saved");
  await page.reload();
  await expect(page.locator("small").filter({hasText:/Upstairs.*Puja room.*Storeroom/})).toBeVisible();
  await expect(page.locator("small").filter({hasText:/Left · Kitchen.*Back · Bathroom.*Right · Bedroom/})).toBeVisible();
  await input.fill("Could you remove the store room from the upper floor?");
  await input.press("Enter");
  await expect(page.getByText(/Delete this room.*Upper floor.*Storeroom/)).toBeVisible();
  await press("Cancel deletion");
  await expect(page.locator("small").filter({hasText:/Upstairs.*Puja room.*Storeroom/})).toBeVisible();
});

test("Mithu replaces an upstairs bedroom with a bathroom only after review", async ({page})=>{
  test.setTimeout(90000);
  const press = (name:string)=>page.getByRole("button",{name,exact:true}).click();
  await page.goto("/login");
  await page.getByLabel("Email address").fill("replace@example.invalid");
  await press("Send code");
  await page.getByLabel("Email code").fill("123456");
  await press("Verify code");
  await page.getByLabel("Display name").fill("Guest");
  await press("Continue");
  await page.getByRole("link",{name:"Create a place"}).click();
  await page.getByLabel("Place name").fill("Two storeys");
  await press("Create a place");
  await press("Skip interview");
  await page.getByLabel("What do you remember?").fill("Kitchen on the ground floor. Upstairs a bedroom on the left and a bedroom on the right.");
  await press("Show me a preview");
  await press("Keep changes");
  const bar=page.getByRole("region",{name:"Ask Mithu"});
  const request=async()=>{
    const input=bar.getByLabel("Your change and story");
    await input.fill("In upper floor, I want one bathroom, remove one bedroom and add one bathroom.");
    await input.press("Enter");
    await expect(bar.getByText("Which room should I replace?")).toBeVisible();
    await press("Upper floor · Bedroom · Left");
    await expect(page.getByText(/Replace this room.*Upper floor · Left · Bedroom.*Bathroom/)).toBeVisible();
  };
  await request();
  await press("Cancel replacement");
  await request();
  await press("Replace room");
  await expect(page.getByRole("button",{name:"Undo last change"})).toBeVisible();
  await page.reload();
  await expect(page.getByText(/Upstairs.*Left · Bathroom.*Right · Bedroom/)).toBeVisible({timeout:15000});
  await press("Upper floor");
  const input=bar.getByLabel("Your change and story");
  await input.fill("Add a storeroom in behind the kitchen in the ground floor.");
  await input.press("Enter");
  const review=page.getByRole("dialog");
  await expect(review).toContainText("Storeroom");
  await expect(review).toContainText("Ground floor · Back");
  await press("Approve");
  await expect(bar.getByRole("status")).toContainText("Change saved");
  await page.reload();
  await expect(page.locator("small").filter({hasText:/Back · Storeroom/})).toBeVisible();
  await expect(page.getByText(/Upstairs.*Left · Bathroom.*Right · Bedroom/)).toBeVisible();
});
