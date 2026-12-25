// Scrolls through the hero with real wheel events (fast, backwards, slow) and
// captures frames, so flashes or jumps in the fly-through show up on a sheet.
import { chromium } from "playwright";
import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync } from "node:fs";

const url = process.argv[2] || "http://127.0.0.1:5173/";
const W = 1440, H = 900;
rmSync("shots/motion", { recursive: true, force: true });
mkdirSync("shots/motion", { recursive: true });

const browser = await chromium.launch({ args: ["--ignore-gpu-blocklist", "--enable-gpu", "--use-angle=d3d11"] });
const page = await browser.newPage({ viewport: { width: W, height: H } });
page.on("pageerror", (e) => console.log("pageerror:", e.message));
await page.goto(url, { waitUntil: "networkidle" });
await page.waitForSelector(".hero.is-ready");
await page.mouse.move(W * 0.6, H * 0.5);

async function run(name, steps, delta, gap, frames) {
  let f = 0;
  const log = [];
  for (let i = 0; i < steps; i++) {
    await page.mouse.wheel(0, delta);
    await page.waitForTimeout(gap);
    if (i % Math.max(1, Math.floor(steps / frames)) === 0) {
      const d = await page.evaluate(() => window.__brisq.hero.debug());
      log.push(`${d.raw.toFixed(3)}/${d.ps.toFixed(3)}`);
      await page.screenshot({ path: `shots/motion/${name}-${String(f).padStart(2, "0")}.png` });
      if (process.env.PROBE) console.log(name, f, await page.evaluate(() => ({ cls: document.documentElement.className, y: scrollY, at: document.elementsFromPoint(720, 890).slice(0, 4).map((e) => e.tagName + "." + (e.className.baseVal ?? e.className)).join(" | "), stage: Math.round(document.querySelector(".hero__stage").getBoundingClientRect().bottom), demo: Math.round(document.querySelector("#demo").getBoundingClientRect().top) })));
      f++;
    }
  }
  // let it come to rest
  for (let k = 0; k < 4; k++) {
    await page.waitForTimeout(250);
    const d = await page.evaluate(() => window.__brisq.hero.debug());
    log.push(`${d.raw.toFixed(3)}/${d.ps.toFixed(3)}`);
    await page.screenshot({ path: `shots/motion/${name}-${String(f++).padStart(2, "0")}.png` });
  }
  console.log(name, log.join("  "));
}

await run("fast", 14, 520, 70, 14); // flick all the way through and past
await run("back", 16, -480, 80, 14); // and straight back up
await page.evaluate(() => window.__brisq.lenis.scrollTo(window.__brisq.hero.pinDistance() * 0.55, { immediate: true }));
await page.waitForTimeout(800);
await run("slow", 40, 60, 90, 14); // slowly through the push and fly-through
await browser.close();
execFileSync("python", ["scripts/motion_sheet.py"], { stdio: "inherit" });
