const { chromium } = require("playwright-core");
const fs = require("fs");
const OUT = `private/captures/frames-${Date.now()}`;
const URL = "http://127.0.0.1:3199/demo";

(async () => {
  const browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  const shot = async (page, name) => {
    await page.screenshot({ path: `${OUT}/${name}.png` });
    console.log("shot", name);
  };
  const phone = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const p = await phone.newPage();
  await p.goto(URL, { waitUntil: "networkidle" });
  await p.getByRole("button", {name: /Sample courtyard/i}).click();
  await p.waitForTimeout(4000);
  await shot(p, "phone-room");
  await p.mouse.click(145, 300);
  await p.waitForTimeout(1200);
  await shot(p, "phone-card");
  const hold = p.getByRole("button", { name: /Hold to speak/ });
  if (await hold.count()) {
    await hold.hover();
    await p.mouse.down();
    await p.waitForTimeout(900);
    await shot(p, "phone-card-listening");
    await p.mouse.up();
    await p.waitForTimeout(900);
    await shot(p, "phone-card-after-hold");
  }
  await p.getByTitle("Play the room").click();
  for (let i = 0; i < 20; i += 1) {
    await p.screenshot({ path: `${OUT}/seq-${String(i).padStart(2, "0")}.png` });
    await p.waitForTimeout(100);
  }
  await p.waitForTimeout(800);
  await shot(p, "phone-playing");
  const wide = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const d = await wide.newPage();
  await d.goto(URL, { waitUntil: "networkidle" });
  await d.getByRole("button", {name: /Sample courtyard/i}).click();
  await d.waitForTimeout(4000);
  await shot(d, "desktop-room");
  await d.getByTitle("Play the room").click();
  await d.waitForTimeout(1400);
  await shot(d, "desktop-playing");
  await browser.close();
  console.log("done", fs.readdirSync(OUT).length, "files");
})().catch((e) => { console.error("FAILED", e.message); process.exit(1); });
