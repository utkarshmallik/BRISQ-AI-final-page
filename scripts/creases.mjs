// Plays the whole demo and checks that no fold line touches a line of text, on every letter.
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
mkdirSync("shots/creases", { recursive: true });
const base = process.env.BASE || "http://127.0.0.1:4173";
const LONG = "Maximilian-Alexander Featherstonehaugh-Montgomery";
const b = await chromium.launch({ args: ["--use-angle=d3d11"] });
let failures = 0, checked = 0;

const measure = () => [...document.querySelectorAll("#demo .letter.is-open:not(.is-moving)")].map((li) => {
  const flat = li.querySelector(".sheet__flat");
  const top0 = flat.getBoundingClientRect().top;
  const cs = getComputedStyle(flat);
  const creases = [1, 2].map((i) => parseFloat(cs.getPropertyValue(`--crease-${i}`))).filter((n) => !isNaN(n));
  const want = li.classList.contains("letter--agent") ? 2 : 1;
  const lines = [];
  const w = document.createTreeWalker(flat, NodeFilter.SHOW_TEXT);
  const r = document.createRange();
  for (let n = w.nextNode(); n; n = w.nextNode()) {
    if (!n.textContent.trim() || n.parentElement.closest(".sheet__foldbtn")) continue;
    r.selectNodeContents(n);
    for (const q of r.getClientRects()) if (q.height) lines.push({ t: q.top - top0, b: q.bottom - top0, txt: n.textContent.trim().slice(0, 40) });
  }
  const hits = [];
  for (const c of creases.slice(0, want)) for (const l of lines) if (c + 3 > l.t && c - 3 < l.b) hits.push(`crease ${Math.round(c)} hits "${l.txt}" (${Math.round(l.t)}–${Math.round(l.b)})`);
  const crOpacity = getComputedStyle(flat.querySelector(".sheet__creases")).opacity;
  return { id: li.dataset.id, kind: li.className.match(/letter--(\w+)/)[1], H: flat.offsetHeight, creases: creases.slice(0, want).map(Math.round), missing: creases.length < want, behind: getComputedStyle(flat.querySelector(".sheet__creases")).zIndex === "-1", crOpacity, hits };
});

async function settle(page) {
  await page.waitForFunction(() => !document.querySelector("#demo .is-moving"), null, { timeout: 15000 }).catch(() => {});
  await page.waitForTimeout(900);
}

for (const v of [{ n: "1440", w: 1440, h: 900, m: false }, { n: "390", w: 390, h: 844, m: true }]) {
  for (const [pg, path, intents] of [["home", "/", ["estate", "clinic", "home"]], ["realtor", "/realtor-engine/", ["estate"]]]) {
    for (const intent of intents) for (const name of ["Sarah", LONG]) {
      const ctx = await b.newContext({ viewport: { width: v.w, height: v.h }, deviceScaleFactor: v.m ? 2 : 1, isMobile: v.m, hasTouch: v.m });
      const page = await ctx.newPage();
      page.on("pageerror", (e) => { failures++; console.log("PAGE ERROR", pg, v.n, e.message); });
      await page.goto(base + path, { waitUntil: "networkidle" });
      await page.evaluate(() => { window.__brisq.lenis.scrollTo("#demo", { immediate: true, force: true }); window.__brisq.ScrollTrigger.update(); });
      await page.waitForTimeout(400);
      if (intent !== "estate") await page.click(`#demo input[name="intent"][value="${intent}"]`, { force: true });
      await page.fill("#lead-name", name);
      await settle(page);
      const seen = new Map();
      const record = async () => { for (const m of await page.evaluate(measure)) seen.set(m.id + "@" + m.H, m); };
      await record();
      for (let step = 0; step < 14; step++) {
        const ready = await page.waitForFunction(() => ['[data-act="reply"]', '[data-act="next"]'].some((q) => { const e = document.querySelector("#demo " + q); return e && !e.hidden && e.offsetParent && e.getAttribute("aria-disabled") !== "true"; }), null, { timeout: 20000 }).then(() => true, () => false);
        if (!ready) break;
        await page.evaluate(() => {
          for (const q of ['[data-act="reply"]', '[data-act="next"]']) { const e = document.querySelector("#demo " + q); if (e && !e.hidden && e.offsetParent && e.getAttribute("aria-disabled") !== "true") { e.click(); return; } }
        });
        await settle(page);
        await record();
      }
      // reopen every folded letter too
      const nStrips = await page.evaluate(() => document.querySelectorAll("#demo .letter__line").length);
      for (let i = 0; i < nStrips; i++) {
        const did = await page.evaluate((i) => { const e = document.querySelectorAll("#demo .letter__line")[i]; if (!e || e.hidden) return false; e.click(); return true; }, i);
        if (did) { await settle(page); await record(); }
      }
      const tag = `${pg}-${v.n}-${intent}-${name === "Sarah" ? "short" : "long"}`;
      await page.evaluate(() => document.querySelector("#demo .stack").scrollIntoView({ block: "start" }));
      await page.waitForTimeout(300);
      await page.locator("#demo .stack").screenshot({ path: `shots/creases/${tag}.png` });
      const ids = new Set();
      for (const m of seen.values()) {
        checked++; ids.add(m.id);
        if (m.hits.length || m.missing || !m.behind) { failures++; console.log("FAIL", tag, m.id, m.kind, m.missing ? "no crease value" : "", m.behind ? "" : "not behind", m.hits.join("; ")); }
      }
      console.log(tag, "letters checked:", [...ids].join(", "));
      await ctx.close();
    }
  }
}
console.log(failures ? `${failures} FAILURES` : "ALL PASS", "—", checked, "letter states checked");
await b.close();
