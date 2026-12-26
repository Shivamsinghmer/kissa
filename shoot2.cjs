const { chromium } = require("playwright-core");
const fs = require("fs");
const OUT = `private/captures/frames2-${Date.now()}`;
const URL = "http://127.0.0.1:3199/demo";
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  const shot = async (page, name) => page.screenshot({ path: `${OUT}/${name}.png` });
  const phone = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const p = await phone.newPage();
  await p.goto(URL, { waitUntil: "networkidle" });
  await p.getByRole("button", {name: /Sample courtyard/i}).click();
  await p.waitForTimeout(4000);
  await shot(p, "phone-room");
  await p.mouse.click(145, 300);
  await p.waitForTimeout(1400);
  await shot(p, "phone-card");
  for (let i = 0; i < 3; i += 1) {
    await shot(p, `seq-${String(i).padStart(2, "0")}`);
    await p.waitForTimeout(80);
  }
  await p.getByTitle("Play the room").click();
  for (let i = 3; i < 45; i += 1) {
    await shot(p, `seq-${String(i).padStart(2, "0")}`);
    await p.waitForTimeout(80);
  }
  await p.waitForTimeout(900);
  await shot(p, "phone-arrived");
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
  console.log("frames", fs.readdirSync(OUT).length);
})().catch((e) => { console.error("FAILED", e.message); process.exit(1); });
