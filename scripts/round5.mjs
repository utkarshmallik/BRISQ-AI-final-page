// Bottom of both pages, Questions, dashboard copy, icons loaded, and the no-slash fallback.
import { chromium } from "playwright";
import { readFileSync, mkdirSync } from "node:fs";
mkdirSync("shots/r5", { recursive: true });
const base = process.env.BASE || "http://127.0.0.1:4173";
const b = await chromium.launch({ args: ["--use-angle=d3d11"] });
const rect = (page, sel) => page.evaluate((sel) => { const e = document.querySelector(sel); if (!e) return null; const r = e.getBoundingClientRect(); return { top: Math.round(r.top), bottom: Math.round(r.bottom) }; }, sel);
for (const v of [{ n: "1440", w: 1440, h: 900, m: false }, { n: "390", w: 390, h: 844, m: true }]) {
  for (const [name, path] of [["home", "/"], ["realtor", "/realtor-engine/"]]) {
    const ctx = await b.newContext({ viewport: { width: v.w, height: v.h }, deviceScaleFactor: v.m ? 2 : 1, isMobile: v.m, hasTouch: v.m });
    const page = await ctx.newPage();
    page.on("pageerror", (e) => console.log(name, v.n, "pageerror", e.message));
    await page.goto(base + path, { waitUntil: "networkidle" });
    await page.waitForTimeout(800);
    // icons in the head load
    const icons = await page.evaluate(async () => Promise.all([...document.querySelectorAll('link[rel~="icon"],link[rel="apple-touch-icon"]')].map(async (l) => l.getAttribute("href") + " " + (await fetch(l.href)).status)));
    const og = await page.evaluate(() => document.querySelector('meta[property="og:image"]').content);
    const ogLocal = await page.evaluate(async (u) => (await fetch(new URL(u).pathname)).status, og);
    if (v.n === "1440") console.log(name, "icons:", icons.join(", "), "| og:", og, ogLocal);
    // questions
    await page.evaluate(() => { window.__brisq.lenis.scrollTo("#questions", { immediate: true, force: true, offset: -70 }); window.__brisq.ScrollTrigger.update(); });
    await page.waitForTimeout(900);
    await page.screenshot({ path: `shots/r5/${name}-${v.n}-questions.png` });
    if (name === "realtor") {
      await page.evaluate(() => { window.__brisq.lenis.scrollTo("#dashboard", { immediate: true, force: true, offset: 0 }); window.__brisq.ScrollTrigger.update(); });
      await page.waitForTimeout(1200);
      await page.screenshot({ path: `shots/r5/${name}-${v.n}-dash.png` });
    }
    // very bottom
    await page.evaluate(() => { const B = window.__brisq; B.lenis.scrollTo(document.documentElement.scrollHeight, { immediate: true, force: true }); B.ScrollTrigger.update(); });
    await page.waitForTimeout(2500);
    const nav = await rect(page, ".nav"), h2 = await rect(page, ".close__copy h2"), btn = await rect(page, ".close__copy .btn"), foot = await rect(page, ".foot");
    // the b: project the scene's b? use the canvas pixel check instead: screenshot is the proof
    console.log(name, v.n, "bottom: nav", nav.bottom, "| h2", h2.top, "-", h2.bottom, "| button", btn.top, "-", btn.bottom, "| footer", foot.top, "-", foot.bottom, "of", v.h, h2.top > nav.bottom && foot.bottom <= v.h ? "OK" : "PROBLEM");
    await page.screenshot({ path: `shots/r5/${name}-${v.n}-bottom.png` });
    await ctx.close();
  }
}
// a host that wrongly serves the home page for /realtor-engine
const ctx = await b.newContext();
const page = await ctx.newPage();
await page.route(base + "/realtor-engine", (r) => r.fulfill({ status: 200, contentType: "text/html", body: readFileSync("dist/index.html", "utf8") }));
await page.goto(base + "/realtor-engine");
await page.waitForURL("**/realtor-engine/", { timeout: 5000 }).catch(() => {});
console.log("fallback host:", page.url(), await page.title());
await b.close();
