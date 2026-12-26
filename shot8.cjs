const { chromium } = require("playwright-core");
(async () => {
  const b = await chromium.launch({ channel: "chrome", args: ["--enable-unsafe-swiftshader"] });
  for (const [w, h, name] of [[390, 844, "p390"], [1280, 800, "d1280"]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h } });
    const p = await ctx.newPage();
    const errs = [];
    p.on("console", (m) => { if (m.type() === "error") errs.push(m.text().slice(0, 140)); });
    await p.goto("http://127.0.0.1:3199/demo", { waitUntil: "networkidle" });
    await p.getByRole("button", {name: /Sample courtyard/i}).click();
    await p.waitForTimeout(9000);
    await p.screenshot({ path: `private/captures/x-${name}.png` });
    console.log(name, JSON.stringify(errs.slice(0, 4)));
    await ctx.close();
  }
  await b.close();
})().catch((e) => { console.error("FAILED", e.message); process.exit(1); });
