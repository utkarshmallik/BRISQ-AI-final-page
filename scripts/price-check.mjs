// Pricing: totals at fixed values, keyboard and touch on the slider; FAQ; phone dashboard filter.
import { chromium } from "playwright";
const url = process.env.URL || "http://127.0.0.1:5173/";
const b = await chromium.launch({ args: ["--use-angle=d3d11"] });
const go = async (page, sel, off = 90) => {
  await page.evaluate(({ sel, off }) => { const el = document.querySelector(sel); window.__brisq.lenis.scrollTo(el.getBoundingClientRect().top + scrollY - off, { immediate: true, force: true }); }, { sel, off });
  await page.waitForTimeout(500);
};
const read = (page) => page.evaluate(() => ({
  n: document.querySelector("[data-count]").textContent,
  totals: [...document.querySelectorAll("[data-total]")].map((e) => e.textContent).join(" / "),
  result: document.querySelector("[data-result]").textContent,
}));

let ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
let page = await ctx.newPage();
page.on("pageerror", (e) => console.log("pageerror", e.message));
await page.goto(url, { waitUntil: "networkidle" });
await page.waitForTimeout(800);
await go(page, ".price__calc");
for (const v of [0, 1, 9, 10, 11, 25]) {
  await page.evaluate((v) => { const r = document.querySelector(".price__range"); r.value = String(v); r.dispatchEvent(new Event("input", { bubbles: true })); }, v);
  await page.waitForTimeout(700);
  console.log(JSON.stringify(await read(page)));
  if (v === 10 || v === 0) await page.screenshot({ path: `shots/sections/price-1440-${v}.png` });
}
// keyboard: focus, Home, then ArrowRight x6, End
await page.focus(".price__range");
await page.keyboard.press("Home");
for (let i = 0; i < 6; i++) await page.keyboard.press("ArrowRight");
await page.waitForTimeout(700);
console.log("keys → 6:", JSON.stringify(await read(page)));
await page.screenshot({ path: "shots/sections/price-1440-focus.png" });
// FAQ
await go(page, ".faq");
await page.click(".faq__item:nth-child(4) summary");
await page.waitForTimeout(700);
await page.screenshot({ path: "shots/sections/faq-1440-open.png" });
await ctx.close();

ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
page = await ctx.newPage();
await page.goto(url, { waitUntil: "networkidle" });
await page.waitForTimeout(800);
await go(page, ".price__control");
const box = await page.locator(".price__range").boundingBox();
// touch: tap near the 10 mark, then at the far right
const at = (f) => ({ x: box.x + 15 + (box.width - 30) * f, y: box.y + box.height / 2 });
await page.touchscreen.tap(at(0.4).x, at(0.4).y);
await page.waitForTimeout(700);
console.log("tap at 10:", JSON.stringify(await read(page)));
await page.screenshot({ path: "shots/sections/price-390-tap10.png" });
await page.touchscreen.tap(at(1).x, at(1).y);
await page.waitForTimeout(700);
console.log("tap at end:", JSON.stringify(await read(page)));
// dashboard filter must not move the page
await go(page, ".dash__tools");
for (const f of ["needs", "booked", "all", "following"]) {
  const before = await page.evaluate(() => document.querySelector(".dash__tools").getBoundingClientRect().top);
  await page.tap(`[data-filter="${f}"]`);
  await page.waitForTimeout(800);
  const after = await page.evaluate(() => document.querySelector(".dash__tools").getBoundingClientRect().top);
  console.log(`filter ${f}: bar moved ${(after - before).toFixed(1)}px`);
}
await page.screenshot({ path: "shots/sections/dash-390-filters.png" });
await b.close();
