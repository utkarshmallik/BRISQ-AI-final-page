// Renders the stills of the night town used by the Realtor Engine hero.
import { chromium } from "playwright";
const browser = await chromium.launch({ args: ["--ignore-gpu-blocklist", "--enable-gpu", "--use-angle=d3d11"] });
for (const v of [
  { name: "town-night", width: 1440, height: 900, dpr: 1.6667, mobile: false },
  { name: "town-night-phone", width: 390, height: 844, dpr: 2, mobile: true },
]) {
  const ctx = await browser.newContext({ viewport: { width: v.width, height: v.height }, deviceScaleFactor: v.dpr, isMobile: v.mobile, hasTouch: v.mobile });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => console.log(`pageerror: ${e.message}`));
  await page.goto("http://127.0.0.1:5173/", { waitUntil: "networkidle" });
  await page.waitForSelector(".hero.is-ready");
  await page.addStyleTag({ content: ".hero__copy,.nav,.hero__scrim,.hero__lines,.skip{visibility:hidden!important}" });
  if (!v.mobile) await page.mouse.move(v.width * 0.5, v.height * 0.5);
  await page.waitForTimeout(5000);
  await page.locator(".hero__stage").screenshot({ path: `shots/${v.name}.png` });
  console.log("saved", v.name);
  await ctx.close();
}
await browser.close();
