// Frame rate while scrolling through the sunrise ending (it renders only while scrolling).
import { chromium } from "playwright";
const url = process.argv[2] || "http://127.0.0.1:4173/";
const b = await chromium.launch({ args: ["--use-angle=d3d11", "--disable-frame-rate-limit", "--disable-gpu-vsync"] });
const page = await b.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto(url, { waitUntil: "networkidle" });
await page.waitForTimeout(1500);
await page.evaluate(() => { const el = document.querySelector("#close"); window.scrollTo(0, el.getBoundingClientRect().top + scrollY - innerHeight * 0.6); });
await page.waitForTimeout(2500);
const r = await page.evaluate(() => new Promise((res) => {
  const times = []; let last = performance.now(); let n = 0;
  const step = (t) => {
    times.push(t - last); last = t;
    window.scrollTo(0, scrollY + 2);
    if (++n < 240) requestAnimationFrame(step); else res(times);
  };
  requestAnimationFrame(step);
}));
const ts = r.slice(10).sort((a, b) => a - b);
const avg = ts.reduce((a, b) => a + b, 0) / ts.length;
console.log(`close while scrolling: ${(1000 / avg).toFixed(1)}fps (p95 ${ts[Math.floor(ts.length * 0.95)].toFixed(1)}ms)`);
await b.close();
