// Measures frame rate at a few hero positions. usage: node scripts/fps.mjs [url] [width] [height] [query]
import { chromium } from "playwright";
const url = process.argv[2] || "http://127.0.0.1:4173/";
const w = +(process.argv[3] || 1440), h = +(process.argv[4] || 900);
const b = await chromium.launch({ args: ["--ignore-gpu-blocklist", "--enable-gpu", "--use-angle=d3d11", "--disable-frame-rate-limit"] });
const p = await (await b.newContext({ viewport: { width: w, height: h } })).newPage();
await p.goto(url, { waitUntil: "networkidle" });
await p.waitForSelector(".hero.is-ready", { timeout: 40000 });
await p.mouse.move(w * 0.7, h * 0.4);
const out = [];
for (const pct of [0, 0.3, 0.55, 0.75]) {
  await p.evaluate((pct) => {
    const y = document.querySelector(".hero").parentElement.offsetHeight * pct; // pin spacer
    window.scrollTo(0, y);
  }, pct);
  await p.waitForTimeout(1200);
  const r = await p.evaluate(() => new Promise((res) => {
    const t = []; let last = performance.now();
    const f = (now) => { t.push(now - last); last = now; if (t.length < 240) requestAnimationFrame(f); else res(t); };
    requestAnimationFrame(f);
  }));
  r.sort((a, b) => a - b);
  const avg = r.reduce((a, b) => a + b, 0) / r.length;
  out.push(`${pct}: ${(1000 / avg).toFixed(1)}fps (p95 ${r[Math.floor(r.length * 0.95)].toFixed(1)}ms)`);
}
console.log(w + "x" + h, out.join("  |  "));
await b.close();
