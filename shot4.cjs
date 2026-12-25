const { chromium } = require("playwright-core");
const fs = require("fs");
const OUT = "/tmp/frames3";
const URL = "http://127.0.0.1:3199/";
(async () => {
  fs.rmSync(OUT, { recursive: true, force: true });
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({
    executablePath: "/usr/bin/google-chrome",
    args: ["--enable-unsafe-swiftshader", "--no-sandbox"],
  });
  const wide = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const d = await wide.newPage();
  await d.goto(URL, { waitUntil: "networkidle" });
  await d.waitForTimeout(6000);
  await d.screenshot({ path: "/downloads/r2-1280-room.png" });
  await d.getByTitle("Play the room").click();
  await d.waitForTimeout(1500);
  await d.screenshot({ path: "/downloads/r2-1280-playing.png" });

  const phone = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const p = await phone.newPage();
  await p.goto(URL, { waitUntil: "networkidle" });
  await p.waitForTimeout(6000);
  await p.screenshot({ path: "/downloads/r2-390-room.png" });
  await p.mouse.click(190, 300);
  await p.waitForTimeout(1600);
  await p.screenshot({ path: "/downloads/r2-390-card.png" });
  for (let i = 0; i < 3; i += 1) {
    await p.screenshot({ path: `${OUT}/seq-${String(i).padStart(2, "0")}.png` });
    await p.waitForTimeout(80);
  }
  await p.getByTitle("Play the room").click();
  for (let i = 3; i < 45; i += 1) {
    await p.screenshot({ path: `${OUT}/seq-${String(i).padStart(2, "0")}.png` });
    await p.waitForTimeout(80);
  }
  await p.waitForTimeout(1000);
  await p.screenshot({ path: `${OUT}/seq-45.png` });
  await p.screenshot({ path: "/downloads/r2-390-arrived.png" });
  await browser.close();
  console.log("frames", fs.readdirSync(OUT).length);
})().catch((e) => { console.error("FAILED", e.message); process.exit(1); });
