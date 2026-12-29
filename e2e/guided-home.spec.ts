import { expect, test } from "@playwright/test";

test("a family member can build, find a memory and revisit it without manual editing", async ({
  page,
}) => {
  test.setTimeout(120000);
  await page.setViewportSize({ width: 390, height: 844 });
  const press = (name: string) =>
    page.getByRole("button", { name, exact: true }).click({ timeout: 15000 });
  await page.goto("/login");
  await page.getByLabel("Email address").fill("summer@example.invalid");
  await press("Send code");
  await page.getByLabel("Email code").fill("123456");
  await press("Verify code");
  await page.getByLabel("Display name").fill("Nani");
  await press("Continue");
  await page.getByRole("link", { name: "Create a place" }).click();
  await page.getByLabel("Place name").fill("A summer home");
  await press("Create a place");
  await expect(
    page.getByRole("heading", { name: "Where was your home?" }),
  ).toBeVisible();
  await expect(page.getByLabel("Add to room")).toHaveCount(0);
  await expect
    .poll(() => page.evaluate(() => document.body.scrollWidth))
    .toBe(390);
  await expect(page.locator('img[src="/story/summer.webp"]')).toBeVisible();
  await press("City");
  await expect(page.locator('img[src="/story/city.webp"]')).toBeVisible();
  await press("Skip interview");
  await expect(page.getByRole("button",{name:"Tap to speak"})).toBeEnabled();
  await expect(page.getByText(/The mic sends your voice/)).toBeVisible();
  await page.getByLabel("What do you remember?").fill("zzzzzz");
  await press("Show me a preview");
  await expect(page.locator("aside").getByRole("alert")).toContainText(
    "No matching",
  );
  const intro = "We returned to this old house every summer. ".repeat(36);
  const field = page.getByLabel("What do you remember?");
  await field.fill(
    "A two-storey cottage. Ground floor had a hall, which was big, a kitchen and a bedrroom. A mango tree beside it and on the first floor a store room and a bathroom. A well outside.",
  );
  await press("Show me a preview");
  await expect(
    page.getByText("Left · Kitchen / Back · Sitting room / Right · Bedroom", {
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.getByText(/Upstairs · Left · Storeroom \/ Right · Bathroom/),
  ).toBeVisible();
  await expect(page.getByText(/Does this look right/)).toContainText(
    "Mango tree",
  );
  await expect(page.getByText(/Does this look right/)).toContainText(
    "Water well",
  );
  await press("Upper floor");
  await press("Ground floor");
  await press("Keep it as before");
  await field.fill(
    "Dining hall and puja room. A hand pump. Upstairs a study and wash area.",
  );
  await press("Show me a preview");
  await expect(
    page.getByRole("button", { name: "Ground floor" }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText(/Does this look right/)).toContainText(
    "Hand pump",
  );
  await press("Keep it as before");
  const first =
    intro +
    "Bedroom on the right. Upstairs there was a kitchen at the back and a sewing machine.";
  await field.fill(first);
  await expect(field).toHaveValue(first);
  await press("Show me a preview");
  await expect(
    page.getByText("Right · Bedroom", { exact: true }),
  ).toBeVisible();
  await expect(page.getByText(/Upstairs · Back · Kitchen/)).toBeVisible();
  await expect(page.getByText(/Does this look right/)).toContainText(
    "Sewing machine",
  );
  await press("Upper floor");
  await expect(
    page.getByRole("button", { name: "Upper floor" }),
  ).toHaveAttribute("aria-pressed", "true");
  await press("Floor plan");
  await press("Ground floor");
  await press("3D");
  await press("Keep it as before");
  await expect(field).toHaveValue(first);
  await field.fill(intro + "Kitchen on the left. A radio in the front.");
  await press("Show me a preview");
  await expect(page.getByText("Left · Kitchen", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Upper floor" })).toHaveCount(
    0,
  );
  await press("Keep it as before");
  await page.getByLabel("What do you remember?").fill("Bedroom on the right");
  await press("Show me a preview");
  await expect(page.getByText("Right · Bedroom")).toBeVisible();
  await expect(page.getByText(/Kitchen/)).toHaveCount(0);
  await press("Keep it as before");
  await page
    .getByLabel("What do you remember?")
    .fill("A neem tree in the courtyard and a kitchen on the left");
  await press("Show me a preview");
  await expect(page.getByText(/Does this look right/)).toBeVisible();
  await press("Keep it as before");
  await expect(page.getByLabel("What do you remember?")).toHaveValue(
    "A neem tree in the courtyard and a kitchen on the left",
  );
  await expect(
    page.getByRole("button", { name: "City", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await press("Show me a preview");
  await press("Keep changes");
  await press("Hear or share a memory");
  await press("Neem tree");
  await press("Add a story");
  await page.getByLabel("Your story").fill("Summer shade");
  await press("Save");
  await expect(page.getByText("Summer shade", { exact: true })).toBeVisible();
  const key = await page
    .locator('[id^="memory-story-"]')
    .first()
    .getAttribute("id");
  await page.keyboard.press("Escape");
  const home = page.url();
  await page.goto("/dashboard");
  await page.goto(
    home + "#memory=neem-1&story=" + key!.slice("memory-story-".length),
  );
  await expect(page.getByText("Summer shade", { exact: true })).toBeVisible();
  await expect(page).toHaveURL(home);
  await page.keyboard.press("Escape");
  await press("Walk through home");
  await press("Visit a room");
  await expect(
    page.getByRole("dialog").getByRole("button", { name: /Kitchen/ }),
  ).toBeVisible();
  await press("Close");
  await press("Next room · Kitchen · left");
  await press("Back to home");
  await press("Edit house manually");
  await expect(page.getByLabel("Add to room")).toBeVisible();
  await press("Back to guided view");
  await expect
    .poll(() => page.evaluate(() => document.body.scrollWidth))
    .toBe(390);
});

test.use({
  permissions: ["microphone"],
  launchOptions: {
    args: ["--use-fake-device-for-media-stream", "--enable-unsafe-swiftshader"],
  },
});
test("one tap starts dictation and text sharing remains optional before preview", async ({
  page,
}) => {
  test.setTimeout(80000);
  let recordings = 0;
  let sent = "";
  await page.route("**/api/memory", async (route) => {
    const body = route.request().postDataBuffer()!;
    if (body.includes('name="file"')) {
      recordings++;
      return route.fulfill({ json: { text: "a radio", engine: "saaras" } });
    }
    sent = body.toString();
    return route.fulfill({
      json: {
        actions: ["neem", "radio"],
        home: {
          setting: "city",
          finish: "ochre",
          left: "none",
          back: "none",
          right: "none",
        },
        engine: "105b",
      },
    });
  });
  const press = (name: string) =>
    page.getByRole("button", { name, exact: true }).click({ timeout: 10000 });
  await page.goto("/login");
  await page.getByLabel("Email address").fill("speech@example.invalid");
  await press("Send code");
  await page.getByLabel("Email code").fill("123456");
  await press("Verify code");
  await page.getByLabel("Display name").fill("Nani");
  await press("Continue");
  await page.getByRole("link", { name: "Create a place" }).click();
  await page.getByLabel("Place name").fill("A quiet home");
  await press("Create a place");
  await press("City");
  await press("Skip interview");
  const field = page.getByLabel("What do you remember?");
  await field.fill("a tree and");
  await press("Tap to speak");
  await expect(page.getByRole("checkbox")).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Tap again to stop" }),
  ).toBeVisible();
  await press("Cancel recording");
  expect(recordings).toBe(0);
  await press("Tap to speak");
  await expect(
    page.getByRole("button", { name: "Tap again to stop" }),
  ).toBeVisible();
  await page.waitForTimeout(420); // Let the synthetic audio encoder produce a frame.
  await press("Tap again to stop");
  await expect(field).toHaveValue("a tree and a radio");
  expect(recordings).toBe(1);
  expect(sent).toBe("");
  await page.getByRole("button", {name:/Use Sarvam for text/}).click();
  await field.fill("a neem tree and a radio");
  await press("Show me a preview");
  await expect(page.getByText(/Does this look right/)).toBeVisible();
  expect(sent).toContain("a neem tree and a radio");
  expect(sent).toContain('"setting":"city"');
  expect(sent).not.toContain('"kitchen"');
  await press("Keep it as before");
  await field.fill(
    "Kitchen, large hall and bedrroom. A mango tree. Upstairs a bathroom and a store room.",
  );
  await press("Show me a preview");
  await expect(
    page.getByText(/Upstairs · Left · Bathroom \/ Right · Storeroom/),
  ).toBeVisible();
  await expect(page.getByText(/Does this look right/)).toContainText(
    "Mango tree",
  );
  await expect(page.getByText(/Does this look right/)).not.toContainText(
    "Neem tree",
  );
});

test("a larger family home keeps rooms accessible by name after reload and a subsequent edit", async ({
  page,
}) => {
  // Two reloads of furnished homes on software WebGL can exceed 100 seconds.
  test.setTimeout(210000);
  await page.setViewportSize({ width: 390, height: 844 });
  const press = (name: string) =>
    page.getByRole("button", { name, exact: true }).click({ timeout: 14000 });
  await page.goto("/login");
  await page.getByLabel("Email address").fill("sections@example.invalid");
  await press("Send code");
  await page.getByLabel("Email code").fill("123456");
  await press("Verify code");
  await page.getByLabel("Display name").fill("Guest");
  await press("Continue");
  await page.getByRole("link", { name: "Create a place" }).click();
  await page.getByLabel("Place name").fill("Garden home");
  await press("Create a place");
  await press("Skip interview");
  await page
    .getByLabel("What do you remember?")
    .fill(
      "6 bedrooms. Upstairs 4 bathrooms and a study. A mango tree and a well, a bucket, a stool, a water tap, a cooler and a lota.",
    );
  await press("Show me a preview");
  await expect(page.getByLabel("Home section",{exact:true})).toHaveCount(0);
  const find = page.getByText("Find a room",{exact:true});
  await find.click();
  await page.getByRole("button",{name:/Bedroom 4 ·/}).click();
  await expect(
    page.getByText(/Left · Bedroom.*Back · Bedroom.*Right · Bedroom/),
  ).toBeVisible();
  await press("Upper floor");
  await expect(
    page.locator("small").filter({ hasText: /Upstairs.*Bathroom.*Study/ }),
  ).toBeVisible();
  await press("Keep changes");
  await expect(page.getByLabel("Add a room", { exact: true })).toBeVisible();
  await page.reload();
  await expect(find).toBeVisible();
  await page.getByLabel("Add a room", { exact: true }).selectOption("dining");
  await expect(page.getByText("Left · Dining room", {exact:true})).toBeVisible();
  await press("Keep changes");
  await expect(page.getByLabel("Add a room", {exact:true})).toBeVisible();
  await page.reload();
  await find.click();
  await press("Dining room · Left");
  await expect(page.getByText("Left · Dining room", {exact:true})).toBeVisible();
  await expect
    .poll(() => page.evaluate(() => document.body.scrollWidth))
    .toBe(390);
});

test("a remembered clothesline opens above the living floors and survives reload", async ({page}) => {
  test.setTimeout(90000);
  const press = (name: string) => page.getByRole("button", { name, exact: true }).click({timeout:12000});
  await page.goto("/login");
  await page.getByLabel("Email address").fill("terrace@example.invalid");
  await press("Send code");
  await page.getByLabel("Email code").fill("123456");
  await press("Verify code");
  await page.getByLabel("Display name").fill("Guest");
  await press("Continue");
  await page.getByRole("link",{name:"Create a place"}).click();
  await page.getByLabel("Place name").fill("Summer terrace");
  await press("Create a place");
  await press("Skip interview");
  const input=page.getByLabel("What do you remember?");
  await input.fill("A kitchen. Upstairs a storeroom and a bathroom.");
  await press("Show me a preview");
  await press("Keep changes");
  await press("Describe your home");
  await input.fill("Above the upper floor we have a big chat, where a wires to dry clothes were hanging");
  const models = ["terrace","clothesline"].map(name=>page.waitForResponse(r=>r.url().endsWith("/rooms/"+name+".glb") && r.ok()));
  await press("Show me a preview");
  const roof=page.getByRole("button",{name:"Rooftop",exact:true});
  await expect(roof).toHaveAttribute("aria-pressed","true");
  await Promise.all(models);
  await press("Keep changes");
  await expect(page.getByLabel("Add a room",{exact:true})).toBeVisible();
  await page.reload();
  await press("Upper floor");
  await expect(page.locator("small").filter({hasText:/Upstairs.*Storeroom.*Bathroom/})).toBeVisible();
  await roof.click();
  await press("Walk through home");
  await press("Visit a room");
  await expect(page.getByRole("dialog").getByRole("button",{name:"Rooftop",exact:true})).toBeVisible();
});

test("long kitchen object names never shift the memory panel past its left edge", async ({ page }) => {
  test.setTimeout(90000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  const press = (name: string) => page.getByRole("button", { name, exact: true }).click();
  await page.goto("/login");
  await page.getByLabel("Email address").fill("kitchen@example.invalid");
  await press("Send code");
  await page.getByLabel("Email code").fill("123456");
  await press("Verify code");
  await page.getByLabel("Display name").fill("Guest");
  await press("Continue");
  await page.getByRole("link", { name: "Create a place" }).click();
  await page.getByLabel("Place name").fill("Summer home");
  await press("Create a place");
  await press("Skip interview");
  await page.getByLabel("What do you remember?").fill("Kitchen on the left.");
  await press("Show me a preview");
  await press("Keep changes");
  await press("Hear or share a memory");
  for (const label of [/Pressure cooker/, /Spice cupboard/]) {
    await page.getByRole("button", { name: label }).first().click();
    const panel = page.getByRole("dialog", { name: label });
    await panel.getByRole("button", { name: "Add a story" }).waitFor();
    for (const [width, height] of [[1280, 580], [1600, 724], [844, 390], [320, 568]]) {
      await page.setViewportSize({ width, height });
      await expect.poll(() => panel.evaluate(el => {
        const bounds = el.getBoundingClientRect();
        return [...el.querySelectorAll("h2, header button, [role=tablist], [role=tabpanel]")].every(item => {
          const rect = item.getBoundingClientRect();
          return rect.left >= bounds.left && rect.right <= bounds.right + 1
            && item.scrollWidth <= item.clientWidth + 1;
        }) && el.scrollLeft === 0;
      })).toBe(true);
    }
    await panel.getByRole("button", { name: /Close memories/ }).click();
  }
});

test.describe("touch walkthrough",()=>{
  test.use({hasTouch:true, viewport:{width:390,height:844},reducedMotion:"reduce"});
  test("five saved storeys, real study and dining models, movement and rooftop from the street",async({page})=>{
    test.setTimeout(150000);
    const errors:string[]=[];
    page.on("pageerror",e=>errors.push(e.message));
    const button=(name:string)=>page.getByRole("button",{name,exact:true});
    const press=async(name:string)=>button(name).click({timeout:15000});
    await page.goto("/login");
    await page.getByLabel("Email address").fill("tower@example.invalid");
    await press("Send code");
    await page.getByLabel("Email code").fill("123456");
    await press("Verify code");
    await page.getByLabel("Display name").fill("Guest");
    await press("Continue");
    await page.getByRole("link",{name:"Create a place"}).click();
    await page.getByLabel("Place name").fill("Summer house");
    await press("Create a place");
    await press("Skip interview");
    await page.getByLabel("What do you remember?").fill("Five-storey house. Ground floor kitchen. Upstairs bathroom. Floor 3 study. Floor 4 bedroom. Floor 5 dining room. Rooftop clothesline.");
    await press("Show me a preview");
    await press("Keep changes");
    await expect(page.getByLabel("Add a room",{exact:true})).toBeVisible();
    await page.reload();
    await press("Ground floor");
    await press("Walk through home");
    const picker=page.getByLabel("Go to floor",{exact:true});
    await expect(picker.locator("option")).toHaveText(["Ground floor","Upper floor","Floor 3","Floor 4","Floor 5","Rooftop"]);
    const arrows=page.getByRole("group",{name:"Move around"});
    await expect(arrows.getByRole("button")).toHaveCount(4);
    await page.waitForTimeout(2100);
    await page.screenshot({path:test.info().outputPath("tower.png")});
    const surface=page.locator("canvas").first();
    const before=await surface.screenshot();
    await button("Move right").tap();
    await expect.poll(async()=>!(await surface.screenshot()).equals(before)).toBe(true);
    await press("Visit a room");
    await press("Courtyard");
    await button("Move forward").tap();
    await expect(button("Stop walking")).toHaveCount(0);
    for(const name of ["Move backward","Move left","Move right"]) await button(name).tap();
    await press("Map");
    await expect(arrows).toBeHidden();
    await press("Map");
    for(const [value,kind] of [["2","study"],["4","dining"]]){
      const model=page.waitForResponse(r=>r.url().endsWith("/rooms/"+kind+".glb") && r.ok());
      await picker.selectOption(value);
      await model;
      await press("Visit a room");
      await expect(page.getByRole("dialog").getByRole("button",{name:kind==="study"?/Study ·/:/Dining room ·/})).toBeVisible();
      await press("Close");
    }
    await press("Go to rooftop");
    await expect(picker).toHaveValue("5",{timeout:40000});
    await page.waitForTimeout(800);
    await page.screenshot({path:test.info().outputPath("roof.png")});
    await press("Visit a room");
    await expect(page.getByRole("dialog").getByRole("button",{name:"Rooftop",exact:true})).toBeVisible();
    await press("Close");
    await press("Go downstairs");
    await expect(picker).toHaveValue("4",{timeout:40000});
    await picker.selectOption("0");
    await page.setViewportSize({width:1280,height:760});
    await page.waitForTimeout(900);
    await page.screenshot({path:test.info().outputPath("street.png")});
    expect(errors).toEqual([]);
  });
});
