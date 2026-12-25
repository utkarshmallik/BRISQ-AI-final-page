// Screenshots a pinned section at points of its scroll, or a plain section at its top.
// usage: node scripts/section-shots.mjs <selector> [pcts] [views]     REDUCE=1 for reduced motion
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";

const sel = process.argv[2] || "#street";
const pcts = (process.argv[3] || "0,25,50,75,100").split(",").map(Number);
const only = (process.argv[4] || "1440,390").split(",");
const url = process.env.URL || "http://127.0.0.1:5173/";
const reduce = process.env.REDUCE === "1";
const name = sel.replace(/[^a-z]/gi, "");
mkdirSync("shots/sections", { recursive: true });

const views = [
  { name: "1440", width: 1440, height: 900, dpr: 1, mobile: false },
  { name: "390", width: 390, height: 844, dpr: 2, mobile: true },
].filter((v) => only.includes(v.name));
const browser = await chromium.launch({ args: ["--ignore-gpu-blocklist", "--enable-gpu", "--use-angle=d3d11"] });
for (const v of views) {
  const ctx = await browser.newContext({ viewport: { width: v.width, height: v.height }, deviceScaleFactor: v.dpr, isMobile: v.mobile, hasTouch: v.mobile, reducedMotion: reduce ? "reduce" : "no-preference" });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => console.log(`[${v.name}] pageerror: ${e.message}`));
  page.on("console", (m) => m.type() === "error" && console.log(`[${v.name}] ${m.text()}`));
  await page.goto(url, { waitUntil: "networkidle" });
  await page.waitForTimeout(1200);
  for (const pct of pcts) {
    await page.evaluate(
      ({ sel, pct }) => {
        const el = document.querySelector(sel);
        const b = window.__brisq;
        const st = b.ScrollTrigger.getAll().find((s) => s.trigger === el && s.pin);
        let y;
        if (st) y = st.start + ((st.end - st.start) * pct) / 100;
        else y = el.getBoundingClientRect().top + window.scrollY + (pct / 100) * (el.offsetHeight - innerHeight);
        b.lenis ? b.lenis.scrollTo(y, { immediate: true, force: true }) : window.scrollTo(0, y);
        b.ScrollTrigger.update();
      },
      { sel, pct },
    );
    await page.waitForTimeout(250);
    await page.evaluate(() => window.__brisq.street?.settle?.());
    await page.waitForTimeout(900);
    await page.screenshot({ path: `shots/sections/${name}-${v.name}${reduce ? "-reduce" : ""}-${String(pct).padStart(3, "0")}.png` });
  }
  await ctx.close();
}
await browser.close();
