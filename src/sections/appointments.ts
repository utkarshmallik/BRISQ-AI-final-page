import gsap from "gsap";
import { BUILDINGS, ENVELOPE, buildingSvg, propsSvg } from "../street/buildings";

/**
 * "What we build." One street corner in the street's flat style, three systems on one pavement:
 *  - lead follow-up: the house; an envelope lands at the door and the windows light
 *  - workflow automation: two buildings with a line between their roofs; sheets of paper travel
 *    along it, and each one that arrives lights a window on the other side
 *  - ecommerce automation (in development): the shopfront, parcels at the door, scaffolding up
 * No names or signs on anything.
 */

const BODY = "#1d5743";
const ROOF = "#103a2d";
const TRIM = "#f3f0e6";
const DOOR = "#0c3026";
const POT = "#c9b48e";

/** the line the sheets travel along, from the left roof to the right roof */
const WIRE = "M118 52 Q 190 92 262 82";

function workflow() {
  let n = 0;
  const pane = (x: number, y: number, w: number, h: number) =>
    `<rect class="w" data-w="${n++}" x="${x}" y="${y}" width="${w}" height="${h}" rx="1.5"/><rect x="${x - 3}" y="${y - 3}" width="${w + 6}" height="${h + 6}" rx="2" fill="none" stroke="${TRIM}" stroke-opacity=".55" stroke-width="1.5"/>`;
  // left: a small office, already working (its windows are lit from the start)
  let left = `
    <rect x="14" y="60" width="112" height="200" fill="${BODY}"/>
    <rect x="8" y="50" width="124" height="12" fill="${ROOF}"/>
    <rect x="8" y="60" width="124" height="3" fill="${TRIM}" fill-opacity=".7"/>
    <rect x="112" y="30" width="4" height="22" fill="${TRIM}" fill-opacity=".75"/>`;
  for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) left += `<rect class="w on src" x="${32 + c * 48}" y="${82 + r * 46}" width="28" height="28" rx="1.5"/>`;
  left += `<rect x="52" y="222" width="34" height="38" fill="${DOOR}"/>`;
  // right: a wider block whose windows light as the information arrives
  let right = `
    <rect x="238" y="96" width="132" height="164" fill="${BODY}"/>
    <rect x="232" y="86" width="144" height="12" fill="${ROOF}"/>
    <rect x="232" y="96" width="144" height="3" fill="${TRIM}" fill-opacity=".7"/>
    <rect x="260" y="64" width="4" height="22" fill="${TRIM}" fill-opacity=".75"/>`;
  for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) right += pane(256 + c * 38, 118 + r * 46, 22, 28);
  right += `<rect x="290" y="216" width="30" height="44" fill="${DOOR}"/>
    <rect x="248" y="242" width="18" height="18" fill="${POT}"/><ellipse cx="257" cy="238" rx="12" ry="10" fill="#2a6a50"/>`;
  const wire = `<path class="wire" d="${WIRE}" fill="none" stroke="${TRIM}" stroke-opacity=".8" stroke-width="2"/>`;
  const sheet = (i: number) =>
    `<g class="sheet" data-s="${i}"><g transform="scale(1.45)"><path d="M0 0 v6" stroke="${TRIM}" stroke-width="1.2"/><rect x="-8" y="6" width="16" height="20" rx="1" fill="${TRIM}"/><rect x="-5" y="11" width="10" height="1.6" fill="#b9ae93"/><rect x="-5" y="15" width="10" height="1.6" fill="#b9ae93"/><rect x="-5" y="19" width="6" height="1.6" fill="#b9ae93"/></g></g>`;
  return `<svg class="bld" viewBox="0 0 380 260" width="380" height="260" aria-hidden="true" focusable="false">${left}${right}${wire}${sheet(0)}${sheet(1)}${sheet(2)}</svg>`;
}

/** the shopfront, still being fitted out: scaffolding on one side and parcels at the door */
function shopInDev() {
  const b = BUILDINGS[2];
  const pole = (x: number) => `<rect x="${x}" y="40" width="3.5" height="230" fill="${TRIM}" fill-opacity=".8"/>`;
  const plank = (y: number) => `<rect x="10" y="${y}" width="118" height="5" fill="${POT}"/><rect x="10" y="${y + 5}" width="118" height="2" fill="#a8956f"/>`;
  const brace = `<path d="M18 128 L120 60 M18 60 L120 128" stroke="${TRIM}" stroke-opacity=".45" stroke-width="2"/>`;
  const parcel = (x: number, y: number, w: number, h: number) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#d8c7a2"/><rect x="${x + w / 2 - 2}" y="${y}" width="4" height="${h}" fill="#b9a47c"/>`;
  const extras = `${brace}${pole(14)}${pole(66)}${pole(118)}${plank(56)}${plank(124)}
    ${parcel(98, 246, 26, 24)}${parcel(104, 226, 18, 20)}${parcel(126, 254, 20, 16)}`;
  return `<svg class="bld" viewBox="0 0 ${b.w + 20} ${b.h}" width="${b.w + 20}" height="${b.h}" aria-hidden="true" focusable="false">${b.svg}${extras}</svg>`;
}

export function initAppointments({ reduce }: { reduce: boolean }) {
  const found = document.querySelector<HTMLElement>(".appt");
  if (!found) return;
  const root: HTMLElement = found;
  const estate = root.querySelector<HTMLElement>('[data-appt="estate"]')!;
  const flow = root.querySelector<HTMLElement>('[data-appt="flow"]')!;
  const shop = root.querySelector<HTMLElement>('[data-appt="shop"]')!;

  estate.innerHTML = `<div class="appt__house">${buildingSvg(BUILDINGS[0])}<div class="appt__env">${ENVELOPE}</div></div><div class="appt__props">${propsSvg(0)}</div>`;
  flow.innerHTML = workflow();
  shop.innerHTML = shopInDev();

  const wins = (el: HTMLElement) => Array.from(el.querySelectorAll<SVGRectElement>(".w:not(.src)")).sort((a, b) => +a.dataset.w! - +b.dataset.w!);
  const house = wins(estate);
  const office = wins(flow);
  // the shop is only partly fitted out: just the ground floor lights
  const shopLit = wins(shop).filter((_w, i) => i >= 3).slice(0, 2);
  const env = root.querySelector<HTMLElement>(".appt__env")!;
  const lamp = root.querySelector<SVGRectElement>(".lamp__head");
  const wire = flow.querySelector<SVGPathElement>(".wire")!;
  const sheets = Array.from(flow.querySelectorAll<SVGGElement>(".sheet"));
  const len = wire.getTotalLength();
  const place = (g: SVGGElement, f: number) => {
    const p = wire.getPointAtLength(len * f);
    g.setAttribute("transform", `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`);
    g.style.opacity = String(Math.min(1, f * 8, (1 - f) * 8));
  };

  if (reduce) {
    [...house, ...office, ...shopLit].forEach((w) => w.classList.add("on"));
    lamp?.classList.add("on");
    root.classList.add("is-lit");
    gsap.set(env, { opacity: 1 });
    sheets.forEach((g, i) => place(g, 0.25 + i * 0.25));
    return;
  }

  sheets.forEach((g) => (g.style.opacity = "0"));
  gsap.set(env, { opacity: 0, x: -140, y: -90, rotation: -12 });

  /* the sheets run along the line only while the corner is on screen */
  let arrived = 0;
  let onScreen = false;
  const runSheets = () => {
    const PERIOD = 5.4;
    const ease = gsap.parseEase("settle");
    const t0 = gsap.ticker.time;
    const last = sheets.map(() => 0);
    gsap.ticker.add(() => {
      if (!onScreen) return;
      const t = gsap.ticker.time - t0;
      sheets.forEach((g, i) => {
        const raw = ((t / PERIOD + i / sheets.length) % 1 + 1) % 1;
        // each sheet eases off the pulley, rides the line, and slows into the other roof
        const f = ease(Math.min(1, raw * 1.15));
        place(g, f);
        if (last[i] < 0.86 && raw >= 0.86 && t > 0.5) {
          const w = office[arrived % office.length];
          if (arrived < office.length) w.classList.add("on");
          arrived++;
        }
        last[i] = raw;
      });
    });
  };

  new IntersectionObserver((e) => (onScreen = e[0].isIntersecting), { rootMargin: "80px" }).observe(flow);

  const io = new IntersectionObserver(
    (entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      io.disconnect();
      const tl = gsap.timeline({ defaults: { ease: "settle" } });
      // a lead's email arrives at the house; then the information starts moving; then the shop
      tl.to(env, { opacity: 1, duration: 0.3 }, 0)
        .to(env, { x: 0, duration: 1.1, ease: "heavy" }, 0)
        .to(env, { y: 0, rotation: 0, duration: 1.1, ease: "paper" }, 0)
        .add(() => root.classList.add("is-lit"), 0.95);
      house.forEach((w, i) => tl.add(() => w.classList.add("on"), 1.0 + i * 0.09));
      if (lamp) tl.add(() => lamp.classList.add("on"), 1.2);
      tl.add(runSheets, 1.1);
      shopLit.forEach((w, i) => tl.add(() => w.classList.add("on"), 2.2 + i * 0.3));
    },
    { threshold: 0.35 },
  );
  io.observe(root.querySelector(".appt__scene")!);
}
