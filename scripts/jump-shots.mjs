// "Try it as a lead" jump, then the clinic and home-services verticals.
import { chromium } from "playwright";
const url = process.env.URL || "http://127.0.0.1:5173/";
const b = await chromium.launch({ args: ["--use-angle=d3d11"] });
for (const v of [{ n: "1440", width: 1440, height: 900, m: false }, { n: "390", width: 390, height: 844, m: true }]) {
  const ctx = await b.newContext({ viewport: { width: v.width, height: v.height }, deviceScaleFactor: v.m ? 2 : 1, isMobile: v.m, hasTouch: v.m });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => console.log("pageerror", e.message));
  await page.goto(url, { waitUntil: "networkidle" });
  await page.waitForTimeout(1500);
  await page.click('a[href="#demo"]');
  await page.waitForTimeout(3500);
  await page.screenshot({ path: `shots/sections/jump-${v.n}-1.png` });
  const t = await page.evaluate(() => [document.querySelector("#demo-title").getBoundingClientRect().top, document.querySelector(".nav").getBoundingClientRect().bottom]);
  console.log(v.n, "title top", t[0], "nav bottom", t[1]);
  for (const k of ["clinic", "home"]) {
    await page.click(`label:has(input[value="${k}"])`);
    await page.waitForTimeout(400);
    await page.click('[data-act="reply"]');
    await page.waitForTimeout(3500);
    await page.screenshot({ path: `shots/sections/jump-${v.n}-${k}.png`, fullPage: false });
    console.log(k, "area hidden:", await page.evaluate(() => document.querySelector("#lead-area").closest(".field").hidden));
  }
  await ctx.close();
}
await b.close();
