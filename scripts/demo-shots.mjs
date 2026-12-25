// Drives the "Be the lead" demo and screenshots it, mid-animation and at rest.
// usage: node scripts/demo-shots.mjs [url] [views] [name] [area]
//   REDUCE=1 for reduced motion, KEYS=1 to drive it with the keyboard only.
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";

const url = process.argv[2] || "http://127.0.0.1:5173/";
const only = (process.argv[3] || "1440,390").split(",");
const name = process.argv[4];
const area = process.argv[5];
const reduce = process.env.REDUCE === "1";
const keys = process.env.KEYS === "1";
const tag = process.env.TAG || "";
mkdirSync("shots/demo", { recursive: true });

const views = [
  { name: "1440", width: 1440, height: 900, dpr: 1, mobile: false },
  { name: "390", width: 390, height: 844, dpr: 2, mobile: true },
].filter((v) => only.includes(v.name));

const browser = await chromium.launch({ args: ["--ignore-gpu-blocklist", "--enable-gpu", "--use-angle=d3d11"] });

for (const v of views) {
  const ctx = await browser.newContext({
    viewport: { width: v.width, height: v.height },
    deviceScaleFactor: v.dpr,
    isMobile: v.mobile,
    hasTouch: v.mobile,
    reducedMotion: reduce ? "reduce" : "no-preference",
  });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => console.log(`[${v.name}] pageerror: ${e.message}`));
  page.on("console", (m) => m.type() === "error" && console.log(`[${v.name}] ${m.text()}`));
  await page.goto(url, { waitUntil: "networkidle" });
  await page.waitForTimeout(800);
  const shot = (n) => page.screenshot({ path: `shots/demo/${v.name}${tag}-${n}.png` });

  // jump to the demo
  await page.evaluate(() => {
    const el = document.querySelector("#demo .demo__body");
    const y = el.getBoundingClientRect().top + window.scrollY - 90;
    const b = window.__brisq;
    b.lenis ? b.lenis.scrollTo(y, { immediate: true, force: true }) : window.scrollTo(0, y);
  });
  if (name !== undefined) {
    await page.fill("#lead-name", name);
    await page.fill("#lead-area", area ?? "");
  }
  // the opening exchange: lead's note, then the envelope
  for (const [t, n] of [
    [500, "a1-note"],
    [1500, "a2-envelope"],
    [700, "a3-flap"],
    [700, "a4-rising"],
    [700, "a5-unfold-top"],
    [600, "a6-unfold-bottom"],
    [1800, "a7-rest"],
  ]) {
    await page.waitForTimeout(t);
    await shot(n);
  }

  const press = async (act) => {
    if (keys) {
      await page.evaluate((act) => document.querySelector(`[data-act="${act}"]`).focus(), act);
      // prove it is reachable: tab away and back
      await page.keyboard.press("Shift+Tab");
      await page.keyboard.press("Tab");
      await page.keyboard.press("Enter");
    } else {
      await page.click(`[data-act="${act}"]`);
    }
  };

  await press("next");
  await page.waitForTimeout(1900);
  await shot("b1-followup-mid");
  await page.waitForTimeout(2600);
  await shot("b2-followup");

  await press("reply");
  await page.waitForTimeout(1200);
  await shot("c1-answer-mid");
  await page.waitForTimeout(5200);
  await shot("c2-offer");

  await press("reply");
  await page.waitForTimeout(2300);
  await shot("d1-card-mid");
  await page.waitForTimeout(2500);
  await shot("d2-booked");
  const focused = await page.evaluate(() => document.activeElement?.outerHTML.slice(0, 80));
  console.log(`[${v.name}] focus after booking: ${focused}`);

  // reopen the first strip
  await page.click(".letter__line >> nth=0");
  await page.waitForTimeout(1600);
  await shot("e1-reopened");
  await ctx.close();
}
await browser.close();
