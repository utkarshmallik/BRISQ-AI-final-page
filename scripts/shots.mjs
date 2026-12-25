// Screenshots the hero at fixed points of its scroll, at desktop and phone sizes.
// usage: node scripts/shots.mjs [url] [pcts] [views]
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";

const url = process.argv[2] || "http://127.0.0.1:5173/";
const pcts = (process.argv[3] || "0,25,50,75,90,100").split(",").map(Number);
const only = (process.argv[4] || "1440,390").split(",");
const reduce = process.env.REDUCE === "1";
const noWebgl = process.env.NOWEBGL === "1";
mkdirSync("shots", { recursive: true });

const views = [
  { name: "1440", width: 1440, height: 900, dpr: 1, mobile: false },
  { name: "390", width: 390, height: 844, dpr: 2, mobile: true },
  { name: "360", width: 360, height: 740, dpr: 2, mobile: true },
  { name: "430", width: 430, height: 932, dpr: 2, mobile: true },
].filter((v) => only.includes(v.name));

const args = ["--ignore-gpu-blocklist", "--enable-gpu", "--use-angle=d3d11"];
if (noWebgl) args.push("--disable-webgl", "--disable-3d-apis");
const browser = await chromium.launch({ args });

for (const v of views) {
  const ctx = await browser.newContext({
    viewport: { width: v.width, height: v.height },
    deviceScaleFactor: v.dpr,
    isMobile: v.mobile,
    hasTouch: v.mobile,
    reducedMotion: reduce ? "reduce" : "no-preference",
  });
  const page = await ctx.newPage();
  page.on("console", (m) => {
    if (["error", "warning"].includes(m.type())) console.log(`[${v.name}] ${m.type()}: ${m.text()}`);
  });
  page.on("pageerror", (e) => console.log(`[${v.name}] pageerror: ${e.message}`));
  await page.goto(url, { waitUntil: "networkidle" });
  const tag = reduce ? "-reduce" : noWebgl ? "-nowebgl" : "";
  if (reduce || noWebgl) {
    await page.waitForTimeout(2500);
    await page.screenshot({ path: `shots/hero-${v.name}${tag}.png` });
    await ctx.close();
    continue;
  }
  await page.waitForSelector(".hero.is-ready", { timeout: 40000 });
  if (!v.mobile) await page.mouse.move(v.width * 0.72, v.height * 0.42);
  const fps = await page.evaluate(
    () =>
      new Promise((r) => {
        let n = 0;
        const s = performance.now();
        const f = () => (++n, performance.now() - s < 2000 ? requestAnimationFrame(f) : r(n / 2));
        requestAnimationFrame(f);
      }),
  );
  console.log(`[${v.name}] fps ~${fps}`);
  for (const pct of pcts) {
    await page.evaluate((pct) => {
      const b = window.__brisq;
      const y = (b.hero.pinDistance() * pct) / 100;
      b.lenis ? b.lenis.scrollTo(y, { immediate: true, force: true }) : window.scrollTo(0, y);
    }, pct);
    await page.waitForTimeout(250);
    await page.evaluate(() => window.__brisq.hero.settle());
    await page.waitForTimeout(1600);
    await page.screenshot({ path: `shots/hero-${v.name}-${String(pct).padStart(3, "0")}.png` });
  }
  await ctx.close();
}
await browser.close();
