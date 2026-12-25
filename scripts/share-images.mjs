// Renders public/og.png, public/og-realtor-engine.png (1200x630), favicon-32.png and apple-touch-icon.png.
import { chromium } from "playwright";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";
const r = (p) => "file:///" + resolve(p).replace(/\\/g, "/");
const font = (p) => "data:font/woff2;base64," + readFileSync(p).toString("base64");
const fonts = `
@font-face{font-family:YS;src:url(${font("node_modules/@fontsource/young-serif/files/young-serif-latin-400-normal.woff2")})}
@font-face{font-family:SG;font-weight:100 900;src:url(${font("node_modules/@fontsource-variable/schibsted-grotesk/files/schibsted-grotesk-latin-wght-normal.woff2")})}`;
const mark = `<svg viewBox="0 0 10.2 12" width="22" height="26"><rect width="3" height="12" fill="#F3F0E6"/><path fill="#F3F0E6" fill-rule="evenodd" d="M3.45 5H6.7a3.5 3.5 0 0 1 0 7H3.45ZM6.7 6.75a1.75 1.75 0 1 0 0 3.5a1.75 1.75 0 1 0 0-3.5Z"/></svg>`;
const og = (title, sub) => `<!doctype html><style>${fonts}
*{margin:0}body{width:1200px;height:630px;position:relative;overflow:hidden;background:#0B241C;font-family:SG;color:#F3F0E6}
img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:70% 60%}
.s{position:absolute;inset:0;background:linear-gradient(90deg,rgba(11,36,28,.94) 0,rgba(11,36,28,.8) 46%,rgba(11,36,28,0) 78%)}
.c{position:absolute;left:72px;top:64px;bottom:64px;width:600px;display:flex;flex-direction:column}
.b{display:flex;align-items:center;gap:12px;font-family:YS;font-size:28px}
h1{font-family:YS;font-weight:400;font-size:60px;line-height:1.05;letter-spacing:-.015em;margin-top:auto}
p{color:#C9D3C6;font-size:24px;line-height:1.4;margin-top:22px}
</style><img src="${r("public/img/town-night.jpg")}"><div class="s"></div>
<div class="c"><div class="b">${mark}Brisq AI</div><h1>${title}</h1><p>${sub}</p></div>`;
const b = await chromium.launch();
const page = await b.newPage({ viewport: { width: 1200, height: 630 } });
for (const [file, t, s] of [
  ["public/og.png", "The busywork gets done, even at 11:47&nbsp;pm.", "An AI automation agency. Systems that answer leads, connect your tools and take repetitive work off your team."],
  ["public/og-realtor-engine.png", "Every lead gets an answer, even at 11:47&nbsp;pm.", "Realtor Engine replies to new leads, follows up by email and helps them book a time with you."],
]) {
  mkdirSync("shots", { recursive: true });
  writeFileSync("shots/_og.html", og(t, s));
  await page.goto(r("shots/_og.html"), { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: file });
}
const svg = readFileSync("public/favicon.svg", "utf8");
for (const [file, size, pad] of [["public/favicon-32.png", 32, 0], ["public/apple-touch-icon.png", 180, 1]]) {
  await page.setViewportSize({ width: size, height: size });
  // the apple icon is square and full-bleed (iOS rounds the corners itself)
  const s = pad ? svg.replace('rx="7" ', "") : svg;
  // the apple icon keeps the b inside the middle 62%, so it doesn't crowd the rounded corners
  const inner = pad ? Math.round(size * 0.62) : size;
  await page.setContent(`<style>*{margin:0}body{background:${pad ? "#0F3D2E" : "transparent"};width:${size}px;height:${size}px;display:grid;place-items:center}svg{display:block;width:${inner}px;height:${inner}px}</style>${s}`);
  await page.screenshot({ path: file, omitBackground: !pad });
}
await b.close();
console.log("done");
