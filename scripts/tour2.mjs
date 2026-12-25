// Both pages, top to bottom, at 1440 and 390. The demo video is replaced by a stand-in clip
// (TEST_VIDEO / TEST_POSTER) so the section can be photographed before the real files exist.
import { chromium } from "playwright";
import { mkdirSync, readFileSync, existsSync } from "node:fs";
mkdirSync("shots/tour2", { recursive: true });
const base = process.env.URL || "http://127.0.0.1:5173";
const tv = process.env.TEST_VIDEO, tp = process.env.TEST_POSTER;
const pages = {
  home: ["/", [
    ["hero", "#top", 0], ["hero-lineA", "#top", 0.25], ["what", "#what", "top"], ["what-2", ".appt__scene", "mid"], ["demo", "#demo", "h2"],
    ["how", "#how", 0.3], ["how-end", "#how", 1], ["video", "#realtor-engine", "top"], ["video-2", ".vid__window", "mid"],
    ["questions", "#questions", "top"], ["close", "#close", "top"], ["footer", ".foot", "end"],
  ]],
  realtor: ["/realtor-engine/", [
    ["hero", "#top", "top"], ["video", "#video", "top"], ["video-2", ".vid__window", "mid"], ["demo", "#demo", "h2"], ["street", ".street", 0.3],
    ["dashboard", "#dashboard", "top"], ["dash-app", ".dash__app", "top"], ["pricing", "#pricing", "top"], ["questions", "#questions", "top"], ["close", "#close", "top"], ["footer", ".foot", "end"],
  ]],
};
const only = (process.env.PAGES || "home,realtor").split(",");
const views = (process.env.VIEWS || "1440,390").split(",");
const b = await chromium.launch({ args: ["--use-angle=d3d11", "--autoplay-policy=no-user-gesture-required"] });
for (const key of only) {
  const [path, stops] = pages[key];
  for (const v of [{ n: "1440", w: 1440, h: 900, m: false }, { n: "390", w: 390, h: 844, m: true }].filter((x) => views.includes(x.n))) {
    const ctx = await b.newContext({ viewport: { width: v.w, height: v.h }, deviceScaleFactor: v.m ? 2 : 1, isMobile: v.m, hasTouch: v.m });
    const page = await ctx.newPage();
    if (tv && existsSync(tv)) await page.route("**/video/*.mp4", (r) => r.fulfill({ body: readFileSync(tv), contentType: "video/webm" }));
    if (tp && existsSync(tp)) await page.route("**/video/*.jpg", (r) => r.fulfill({ body: readFileSync(tp), contentType: "image/jpeg" }));
    page.on("pageerror", (e) => console.log(key, v.n, "pageerror", e.message));
    page.on("console", (m) => m.type() === "error" && console.log(key, v.n, m.text()));
    await page.goto(base + path, { waitUntil: "networkidle" });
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
        B.lenis ? B.lenis.scrollTo(y, { immediate: true, force: true }) : scrollTo(0, y);
        B.ScrollTrigger.update();
      }, { sel, where });
      await page.waitForTimeout(400);
      await page.evaluate(() => { window.__brisq.street?.settle?.(); window.__brisq.hero?.settle?.(); });
      await page.waitForTimeout(name.startsWith("video") ? 3200 : 1500);
      await page.screenshot({ path: `shots/tour2/${key}-${v.n}-${String(i++).padStart(2, "0")}-${name}.png` });
    }
    await ctx.close();
  }
}
await b.close();
