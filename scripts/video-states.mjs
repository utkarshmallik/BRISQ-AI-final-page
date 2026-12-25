// The video section in each state (blind closed, half open, playing, finished), the mobile menu,
// and the reduced-motion poster. Uses a stand-in clip via TEST_VIDEO / TEST_POSTER.
import { chromium } from "playwright";
import { mkdirSync, readFileSync, existsSync } from "node:fs";
mkdirSync("shots/video", { recursive: true });
const base = process.env.URL || "http://127.0.0.1:5173";
const tv = process.env.TEST_VIDEO, tp = process.env.TEST_POSTER;
const b = await chromium.launch({ channel: process.env.CHANNEL || undefined, args: ["--use-angle=d3d11", "--autoplay-policy=no-user-gesture-required"] });
const log = [];
for (const v of [{ n: "1440", w: 1440, h: 900, m: false }, { n: "390", w: 390, h: 844, m: true }]) {
  for (const reduce of [false, true]) {
    const ctx = await b.newContext({ viewport: { width: v.w, height: v.h }, deviceScaleFactor: v.m ? 2 : 1, isMobile: v.m, hasTouch: v.m, reducedMotion: reduce ? "reduce" : "no-preference" });
    const page = await ctx.newPage();
    let videoReq = 0;
    page.on("request", (r) => r.url().includes(".mp4") && videoReq++);
    if (tv && existsSync(tv)) await page.route("**/video/*.mp4", (r) => r.fulfill({ body: readFileSync(tv), contentType: "video/webm" }));
    if (tp && existsSync(tp)) await page.route("**/video/*.jpg", (r) => r.fulfill({ body: readFileSync(tp), contentType: "image/jpeg" }));
    page.on("pageerror", (e) => console.log(v.n, "pageerror", e.message));
    await page.goto(base + "/realtor-engine/", { waitUntil: "networkidle" });
    await page.waitForTimeout(800);
    log.push(`${v.n}${reduce ? " reduce" : ""}: video requests before scrolling = ${videoReq}`);
    const shot = (name) => page.screenshot({ path: `shots/video/${v.n}${reduce ? "-reduce" : ""}-${name}.png` });
    const toWindow = () => page.evaluate(() => {
      const el = document.querySelector(".vid__window");
      const y = el.getBoundingClientRect().top + scrollY - (innerHeight - el.offsetHeight) / 2 + (innerWidth < 761 ? 60 : 40);
      const B = window.__brisq; B.lenis ? B.lenis.scrollTo(y, { immediate: true, force: true }) : scrollTo(0, y);
    });
    if (!reduce) {
      // closed and half open: freeze the reveal by hand before it can run
      await page.evaluate(() => window.__brisq.video.blindAt(0));
      await toWindow();
      await page.evaluate(() => window.__brisq.video.blindAt(0));
      await page.waitForTimeout(150);
      await page.evaluate(() => window.__brisq.video.blindAt(0));
      await shot("1-closed");
      await page.evaluate(() => window.__brisq.video.blindAt(0.5));
      await shot("2-half");
      await page.waitForTimeout(3500); // the real reveal finishes and autoplay starts
      await page.evaluate(() => window.__brisq.video.blindAt(1));
      await page.waitForTimeout(2200);
      const st = await page.evaluate(() => { const vd = document.querySelector(".vid__video"); return { paused: vd.paused, muted: vd.muted, t: vd.currentTime.toFixed(1) }; });
      log.push(`${v.n}: autoplay -> ${JSON.stringify(st)}`);
      await shot("3-playing");
      // scroll away: it must pause
      await page.evaluate(() => { const B = window.__brisq; B.lenis.scrollTo(0, { immediate: true, force: true }); });
      await page.waitForTimeout(600);
      log.push(`${v.n}: after leaving, paused = ${await page.evaluate(() => document.querySelector(".vid__video").paused)}`);
      await toWindow();
      await page.waitForTimeout(800);
      // watch with sound restarts unmuted
      await page.click('[data-act="sound"]');
      await page.waitForTimeout(700);
      log.push(`${v.n}: watch with sound -> ${JSON.stringify(await page.evaluate(() => { const vd = document.querySelector(".vid__video"); return { paused: vd.paused, muted: vd.muted, t: vd.currentTime.toFixed(1) }; }))}`);
      // keyboard: focus play/pause and press Space
      await page.focus('[data-act="play"]');
      await page.keyboard.press("Space");
      await page.waitForTimeout(200);
      log.push(`${v.n}: keyboard pause -> paused = ${await page.evaluate(() => document.querySelector(".vid__video").paused)}`);
      await shot("4-paused-focus");
      await page.keyboard.press("Space");
      // finish: jump close to the end and let it run out
      await page.evaluate(() => { const vd = document.querySelector(".vid__video"); vd.currentTime = Math.max(0, (vd.duration || 48) - 1.5); });
      await page.waitForFunction(() => document.querySelector(".vid__video").ended, null, { timeout: 30000 });
      await page.waitForTimeout(400);
      await shot("5-finished");
      // mobile menu
      if (v.m) {
        await page.click(".nav__menu");
        await page.waitForTimeout(1000);
        await page.screenshot({ path: `shots/video/${v.n}-menu.png` });
        await page.keyboard.press("Escape");
        await page.waitForTimeout(600);
        log.push(`menu closes on Esc: ${await page.evaluate(() => document.querySelector("#menu").hidden)}`);
      }
    } else {
      await toWindow();
      await page.waitForTimeout(1500);
      log.push(`${v.n} reduce: paused = ${await page.evaluate(() => document.querySelector(".vid__video").paused)}, big play shown = ${await page.evaluate(() => !document.querySelector(".vid__big").hidden)}`);
      await shot("poster");
    }
    await ctx.close();
  }
}
await b.close();
console.log(log.join("\n"));
