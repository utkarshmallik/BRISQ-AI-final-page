import gsap from "gsap";
import { BUILDINGS, ENVELOPE, buildingSvg, propsSvg } from "../street/buildings";

/**
 * "Built for businesses that book appointments." One street corner in the street's style:
 * a big house for real estate (the packaged offer), a clinic and a home-services cottage with
 * its van, all on one ground line. When the section comes into view the windows light from
 * left to right, as if each business has just answered a lead. No names or signs on anything.
 */

const BODY = "#1d5743";
const ROOF = "#103a2d";
const TRIM = "#f3f0e6";
const DOOR = "#0c3026";

function cottageWithVan() {
  let n = 0;
  const win = (x: number, y: number, w: number, h: number) =>
    `<rect class="w" data-w="${n++}" x="${x}" y="${y}" width="${w}" height="${h}" rx="1.5"/><rect x="${x - 3}" y="${y - 3}" width="${w + 6}" height="${h + 6}" rx="2" fill="none" stroke="${TRIM}" stroke-opacity=".55" stroke-width="1.5"/>`;
  const svg = `
    <rect x="20" y="96" width="170" height="124" fill="${BODY}"/>
    <path d="M8 100 L105 34 L202 100 Z" fill="${ROOF}"/>
    <path d="M8 100 L105 34 L202 100" fill="none" stroke="${TRIM}" stroke-width="3" stroke-linejoin="round"/>
    <rect x="140" y="44" width="18" height="40" fill="${ROOF}"/>
    ${win(40, 122, 36, 38)}
    <rect x="96" y="150" width="34" height="70" fill="${DOOR}"/>
    ${win(100, 154, 26, 18)}
    ${win(146, 122, 30, 38)}
    <!-- the van: plain, no lettering -->
    <g transform="translate(212 132)">
      <rect x="0" y="12" width="118" height="64" rx="5" fill="#e9e3d3"/>
      <path d="M118 30 h24 l18 22 v24 h-42 z" fill="#e9e3d3"/>
      <path d="M124 35 h16 l13 16 h-29 z" fill="#0b2a21"/>
      <rect x="6" y="2" width="104" height="5" rx="2" fill="${TRIM}" fill-opacity=".7"/>
      <rect x="14" y="7" width="3" height="6" fill="${TRIM}" fill-opacity=".7"/><rect x="96" y="7" width="3" height="6" fill="${TRIM}" fill-opacity=".7"/>
      <rect x="0" y="50" width="160" height="5" fill="#2e6b55"/>
      <circle cx="30" cy="78" r="12" fill="#0b2a21"/><circle cx="30" cy="78" r="5" fill="#8a9a90"/>
      <circle cx="130" cy="78" r="12" fill="#0b2a21"/><circle cx="130" cy="78" r="5" fill="#8a9a90"/>
      <rect class="w" data-w="${n++}" x="154" y="58" width="6" height="6" rx="1"/>
    </g>`;
  return `<svg class="bld" viewBox="0 0 380 220" width="380" height="220" aria-hidden="true" focusable="false">${svg}</svg>`;
}

export function initAppointments({ reduce }: { reduce: boolean }) {
  const root = document.querySelector<HTMLElement>("#appointments");
  if (!root) return;
  const estate = root.querySelector<HTMLElement>('[data-appt="estate"]')!;
  const clinic = root.querySelector<HTMLElement>('[data-appt="clinic"]')!;
  const home = root.querySelector<HTMLElement>('[data-appt="home"]')!;

  estate.innerHTML = `<div class="appt__house">${buildingSvg(BUILDINGS[0])}<div class="appt__env">${ENVELOPE}</div></div><div class="appt__props">${propsSvg(0)}</div>`;
  clinic.innerHTML = buildingSvg(BUILDINGS[1]);
  home.innerHTML = cottageWithVan();

  // left to right: the house, then the clinic, then the cottage
  const order = [estate, clinic, home].map((el) =>
    Array.from(el.querySelectorAll<SVGRectElement>(".w")).sort((a, b) => +a.dataset.w! - +b.dataset.w!),
  );
  const env = root.querySelector<HTMLElement>(".appt__env")!;
  const lamp = root.querySelector<SVGRectElement>(".lamp__head");

  const lightAll = () => {
    order.flat().forEach((w) => w.classList.add("on"));
    lamp?.classList.add("on");
    root.classList.add("is-lit");
  };
  if (reduce) {
    lightAll();
    gsap.set(env, { opacity: 1 });
    return;
  }

  gsap.set(env, { opacity: 0, x: -140, y: -90, rotation: -12 });
  const io = new IntersectionObserver(
    (entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      io.disconnect();
      const tl = gsap.timeline({ defaults: { ease: "settle" } });
      // the lead's email arrives at the big house first, then the street answers, business by business
      tl.to(env, { opacity: 1, duration: 0.3 }, 0)
        .to(env, { x: 0, duration: 1.1, ease: "heavy" }, 0)
        .to(env, { y: 0, rotation: 0, duration: 1.1, ease: "paper" }, 0)
        .add(() => root.classList.add("is-lit"), 0.95);
      let at = 1.0;
      order.forEach((list, b) => {
        list.forEach((w, i) => tl.add(() => w.classList.add("on"), at + i * 0.09));
        at += list.length * 0.09 + (b === 0 ? 0.25 : 0.2);
      });
      if (lamp) tl.add(() => lamp.classList.add("on"), 1.2);
    },
    { threshold: 0.35 },
  );
  io.observe(root.querySelector(".appt__scene")!);
}
