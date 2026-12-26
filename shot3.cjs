const { chromium } = require("playwright-core");
const URL = "http://127.0.0.1:3199/demo";
(async () => {
  const browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  const wide = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const d = await wide.newPage();
  d.on("console", (m) => { if (m.type() === "error") console.log("ERR", m.text().slice(0, 200)); });
  await d.goto(URL, { waitUntil: "networkidle" });
  await d.getByRole("button", {name: /Sample courtyard/i}).click();
  await d.waitForTimeout(6000);
  await d.screenshot({ path: "private/captures/r1-1280.png" });
  const phone = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const p = await phone.newPage();
  await p.goto(URL, { waitUntil: "networkidle" });
  await p.getByRole("button", {name: /Sample courtyard/i}).click();
  await p.waitForTimeout(6000);
  await p.screenshot({ path: "private/captures/r1-390.png" });
  await browser.close();
  console.log("ok");
})().catch((e) => { console.error("FAILED", e.message); process.exit(1); });
