const { chromium } = require("playwright-core");
const fs = require("fs");
const OUT = `private/captures/demoframes-${Date.now()}`;
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch({ channel: "chrome", args: ["--enable-unsafe-swiftshader"] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
  const p = await ctx.newPage();
  let i = 0;
  const snap = async () => { await p.screenshot({ path: `${OUT}/f-${String(i).padStart(2, "0")}.png` }); i += 1; };
  await p.goto("https://kissa-sage.vercel.app", { waitUntil: "networkidle", timeout: 60000 });
  await p.waitForTimeout(3000);
  for (let k = 0; k < 3; k += 1) { await snap(); await p.waitForTimeout(600); }
  await p.goto("https://kissa-sage.vercel.app/demo", { waitUntil: "networkidle", timeout: 60000 });
  await p.getByRole("button", {name: /Sample courtyard/i}).click();
  await p.waitForTimeout(9000);
  for (let k = 0; k < 6; k += 1) { await snap(); await p.waitForTimeout(500); }
  const play = p.getByRole("button", { name: /play the room|pause/i });
  if (await play.count()) {
    await play.first().click();
    for (let k = 0; k < 10; k += 1) { await snap(); await p.waitForTimeout(700); }
    await p.keyboard.press("Escape");
    await p.waitForTimeout(800);
  }
  const add = p.getByRole("button", { name: /add a memory/i });
  if (await add.count()) {
    await add.first().click();
    await p.waitForTimeout(1200);
    for (let k = 0; k < 4; k += 1) { await snap(); await p.waitForTimeout(600); }
    const field = p.locator("input[placeholder*='Describe']").first();
    if (await field.count()) { await field.fill("Nani kept the radio in the neem's shade all afternoon."); }
    for (let k = 0; k < 2; k += 1) { await snap(); await p.waitForTimeout(600); }
  }
  await b.close();
  console.log("frames", i);
})().catch((e) => { console.error("FAILED", e.message); process.exit(1); });
