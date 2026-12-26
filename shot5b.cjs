const { chromium } = require("playwright-core");
(async () => {
  const browser = await chromium.launch({ channel: "chrome", args: ["--enable-unsafe-swiftshader"] });
  const phone = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const p = await phone.newPage();
  p.on("console", (m) => console.log("CONSOLE", m.type(), m.text().slice(0, 160)));
  p.on("pageerror", (e) => console.log("PAGEERR", e.message.slice(0, 200)));
  await p.goto("http://127.0.0.1:3199/demo", { waitUntil: "networkidle" });
  await p.getByRole("button", {name: /Sample courtyard/i}).click();
  for (const t of [4000, 6000, 8000]) {
    await p.waitForTimeout(t);
    const has = await p.evaluate(() => {
      const c = document.querySelector("canvas");
      if (!c) return "no canvas";
      const gl = c.getContext("webgl2") || c.getContext("webgl");
      return `${c.width}x${c.height} ctx=${gl ? "yes" : "no"}`;
    });
    console.log("after", t, has);
  }
  await p.screenshot({ path: "private/captures/r3-390-late.png" });
  await browser.close();
})().catch((e) => { console.error("FAILED", e.message); process.exit(1); });
