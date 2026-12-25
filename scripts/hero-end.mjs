// The end of the fly-through (85, 90, 95, 100% of the hero pin) at 1440 and 390.
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
mkdirSync("shots/heroend", { recursive: true });
const url = process.env.URL || "http://127.0.0.1:5173/";
const b = await chromium.launch({ args: ["--use-angle=d3d11"] });
for (const v of [{ n: "1440", w: 1440, h: 900, m: false }, { n: "390", w: 390, h: 844, m: true }]) {
  const ctx = await b.newContext({ viewport: { width: v.w, height: v.h }, deviceScaleFactor: v.m ? 2 : 1, isMobile: v.m, hasTouch: v.m });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => console.log(v.n, "pageerror", e.message));
  await page.goto(url, { waitUntil: "networkidle" });
  await page.waitForTimeout(1500);
  for (const pct of [85, 90, 95, 100]) {
    await page.evaluate((pct) => {
      const B = window.__brisq;
      const st = B.ScrollTrigger.getAll().find((s) => s.pin && s.trigger.classList.contains("hero"));
      B.lenis.scrollTo(st.start + ((st.end - st.start) * pct) / 100, { immediate: true, force: true });
      B.ScrollTrigger.update();
    }, pct);
    await page.waitForTimeout(300);
    await page.evaluate(() => window.__brisq.hero.settle());
    await page.waitForTimeout(900);
    const h2 = await page.evaluate(() => { const r = document.querySelector("#what-title").getBoundingClientRect(); return Math.round(r.top); });
    console.log(v.n, pct + "%", "What we build headline top =", h2, "px");
    await page.screenshot({ path: `shots/heroend/${v.n}-${pct}.png` });
  }
  await ctx.close();
}
await b.close();
