const { chromium } = require("playwright-core");
const fs = require("fs");
const OUT = `private/captures/frames4-${Date.now()}`;
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ channel: "chrome", args: ["--enable-unsafe-swiftshader"] });
  const phone = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const p = await phone.newPage();
  await p.goto("http://127.0.0.1:3199/demo", { waitUntil: "networkidle" });
  await p.getByRole("button", {name: /Sample courtyard/i}).click();
  await p.waitForTimeout(12000);
  await p.mouse.click(190, 300);
  await p.waitForTimeout(2500);
  let i = 0;
  const snap = async () => { await p.screenshot({ path: `${OUT}/seq-${String(i).padStart(2, "0")}.png` }); i += 1; };
  for (let k = 0; k < 3; k += 1) { await snap(); await p.waitForTimeout(70); }
  await p.getByTitle("Play the room").click();
  for (let k = 0; k < 30; k += 1) { await snap(); await p.waitForTimeout(70); }
  await p.waitForTimeout(1200);
  await snap();
  await p.screenshot({ path: "private/captures/r3-390-start.png", clip: { x: 0, y: 0, width: 390, height: 844 } });
  await browser.close();
  console.log("frames", i);
})().catch((e) => { console.error("FAILED", e.message); process.exit(1); });
