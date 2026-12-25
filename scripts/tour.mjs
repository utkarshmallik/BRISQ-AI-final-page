// The whole page, top to bottom: one viewport per stop, at 1440 and 390.
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
mkdirSync("shots/tour", { recursive: true });
const url = process.env.URL || "http://127.0.0.1:5173/";
const stops = [
  ["hero", "#top", 0], ["hero-tunnel", "#top", 0.74], ["demo", "#demo", "h2"], ["street", "#street", 0.3], ["street-end", "#street", 1],
  ["dashboard", "#dashboard", "top"], ["dashboard-app", ".dash__app", "top"], ["appointments", "#appointments", "top"], ["appointments-2", ".appt__scene", "mid"],
  ["pricing", "#pricing", "top"], ["pricing-2", ".price__calc", "top"], ["founder", "#founder", "top"], ["close", "#close", "top"], ["footer", ".foot", "end"],
];
const b = await chromium.launch({ args: ["--use-angle=d3d11"] });
for (const v of [{ n: "1440", w: 1440, h: 900, m: false }, { n: "390", w: 390, h: 844, m: true }]) {
  const ctx = await b.newContext({ viewport: { width: v.w, height: v.h }, deviceScaleFactor: v.m ? 2 : 1, isMobile: v.m, hasTouch: v.m });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => console.log(v.n, "pageerror", e.message));
  page.on("console", (m) => m.type() === "error" && console.log(v.n, m.text()));
  await page.goto(url, { waitUntil: "networkidle" });
  await page.waitForTimeout(1500);
  let i = 0;
  for (const [name, sel, where] of stops) {
    await page.evaluate(({ sel, where }) => {
      const el = document.querySelector(sel);
      const B = window.__brisq;
      const st = B.ScrollTrigger.getAll().find((s) => s.trigger === el && s.pin);
      let y;
      if (typeof where === "number" && st) y = st.start + (st.end - st.start) * where;
      else {
        const top = el.getBoundingClientRect().top + scrollY;
        if (where === "h2") y = el.querySelector("h2").getBoundingClientRect().top + scrollY - 128;
        else if (where === "mid") y = top + el.offsetHeight / 2 - innerHeight / 2;
        else if (where === "end") y = document.documentElement.scrollHeight;
        else y = top;
      }
      B.lenis.scrollTo(y, { immediate: true, force: true });
      B.ScrollTrigger.update();
    }, { sel, where });
    await page.waitForTimeout(400);
    await page.evaluate(() => window.__brisq.street?.settle?.());
    await page.waitForTimeout(1400);
    await page.screenshot({ path: `shots/tour/${v.n}-${String(i++).padStart(2, "0")}-${name}.png` });
  }
  await ctx.close();
}
await b.close();
