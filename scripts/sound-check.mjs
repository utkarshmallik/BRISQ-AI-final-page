// Does the video start with sound? Run in Edge with the browser's normal autoplay rules.
import { chromium } from "playwright";
const b = await chromium.launch({ channel: "msedge", ignoreDefaultArgs: ["--autoplay-policy=no-user-gesture-required"], args: ["--autoplay-policy=document-user-activation-required"] });
const state = (p) => p.evaluate(() => { const v = document.querySelector(".vid__video"); return `paused=${v.paused} muted=${v.muted} t=${v.currentTime.toFixed(1)}`; });
const toVideo = (p) => p.evaluate(() => { const el = document.querySelector(".vid__window"); window.__brisq.lenis.scrollTo(el.getBoundingClientRect().top + scrollY - 120, { immediate: true, force: true }); });
for (const [tapFirst, strict] of [[false, false], [false, true], [true, true]]) {
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
  const p = await ctx.newPage();
  // strict: behave like a browser that refuses sound until the first tap or key (as Safari and most Chrome visits do)
  if (strict) await p.addInitScript(() => {
    let activated = false;
    addEventListener("pointerdown", () => (activated = true), true);
    addEventListener("keydown", () => (activated = true), true);
    const real = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      if (!this.muted && !activated) return Promise.reject(new DOMException("blocked", "NotAllowedError"));
      return real.call(this);
    };
  });
  await p.goto("http://127.0.0.1:5173/realtor-engine/", { waitUntil: "networkidle" });
  await p.waitForTimeout(800);
  if (tapFirst) await p.mouse.click(1200, 300); // a click on empty hero space
  await toVideo(p);
  await p.waitForTimeout(3600);
  console.log((strict ? "[strict] " : "[this browser] ") + (tapFirst ? "clicked the page first:" : "no click before:"), await state(p));
  if (!tapFirst) {
    await p.mouse.click(60, 400); // a tap on the facade
    await p.waitForTimeout(300);
    console.log("  after the first tap:", await state(p));
  }
  await ctx.close();
}
await b.close();
