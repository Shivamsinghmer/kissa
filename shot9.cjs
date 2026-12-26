const { chromium } = require("playwright-core");
(async () => {
  const b = await chromium.launch({ channel: "chrome", args: ["--enable-unsafe-swiftshader"] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
  const p = await ctx.newPage();
  await p.goto("http://127.0.0.1:3199/demo", { waitUntil: "networkidle" });
  await p.getByRole("button", {name: /Sample courtyard/i}).click();
  await p.waitForTimeout(8000);
  const btn = p.getByRole("button", { name: /add a memory/i });
  await btn.click();
  await p.waitForTimeout(1200);
  await p.screenshot({ path: "private/captures/y-sheet.png" });
  const ta = p.locator(".sheet input").first();
  if (await ta.count()) { await ta.fill("Nani kept the radio on the neem's shade all afternoon."); }
  await p.screenshot({ path: "private/captures/y-sheet2.png" });
  const box = await p.evaluate(() => {
    const el = document.querySelector(".sheet input");
    const r = el ? el.getBoundingClientRect() : null;
    return { vh: window.innerHeight, ta: r ? { top: Math.round(r.top), bottom: Math.round(r.bottom) } : null };
  });
  console.log(JSON.stringify(box));
  await b.close();
})().catch((e) => { console.error("FAILED", e.message); process.exit(1); });
