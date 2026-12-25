// Dashboard interactions: filter at 1440, open a card at 390.
import { chromium } from "playwright";
const url = process.env.URL || "http://127.0.0.1:5173/";
const b = await chromium.launch({ args: ["--use-angle=d3d11"] });
async function go(page) {
  await page.goto(url, { waitUntil: "networkidle" });
  await page.waitForTimeout(800);
  await page.evaluate(() => { const el = document.querySelector(".dash__app"); const y = el.getBoundingClientRect().top + scrollY - 90; window.__brisq.lenis.scrollTo(y, { immediate: true, force: true }); });
  await page.waitForTimeout(600);
}
let ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
let page = await ctx.newPage();
page.on("pageerror", (e) => console.log("pageerror", e.message));
await go(page);
await page.screenshot({ path: "shots/sections/dashi-1440-1all.png" });
await page.click('[data-filter="needs"]');
await page.waitForTimeout(250);
await page.screenshot({ path: "shots/sections/dashi-1440-2mid.png" });
await page.waitForTimeout(700);
await page.click('.dash__row[data-id="l11"] button');
await page.waitForTimeout(600);
await page.screenshot({ path: "shots/sections/dashi-1440-3needs.png" });
await page.keyboard.press("Shift+Tab");
await page.keyboard.press("Shift+Tab");
await page.waitForTimeout(200);
await page.screenshot({ path: "shots/sections/dashi-1440-4focus.png" });
await ctx.close();
ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
page = await ctx.newPage();
await go(page);
await page.tap('.dash__row[data-id="l1"] button');
await page.waitForTimeout(500);
await page.screenshot({ path: "shots/sections/dashi-390-1open.png" });
await page.tap('[data-filter="booked"]');
await page.waitForTimeout(900);
await page.screenshot({ path: "shots/sections/dashi-390-2booked.png" });
await b.close();
