import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { BUILDINGS, ENVELOPE, buildingSvg, propsSvg, skylineSvg } from "./buildings";

/**
 * "The street": a pinned horizontal scroll. An envelope carries the light along the street;
 * as it reaches each building, the windows light one by one and a pool of light settles at
 * the door. Scroll drives a smoothed progress `t`, and everything is a pure function of t,
 * so scrolling backwards un-lights the street exactly.
 */

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const inOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export function initStreet({ reduce }: { reduce: boolean }) {
  const root = document.querySelector<HTMLElement>("#street");
  if (!root) return;
  const track = root.querySelector<HTMLElement>(".street__track")!;
  const stops = Array.from(root.querySelectorAll<HTMLElement>(".stop"));
  const carrier = root.querySelector<HTMLElement>(".carrier")!;
  const body = carrier.querySelector<HTMLElement>(".carrier__body")!;
  const cpool = carrier.querySelector<HTMLElement>(".carrier__pool")!;
  const caps = Array.from(root.querySelectorAll<HTMLElement>(".cap"));
  let current = 0;
  function setCurrent(i: number) {
    if (i === current) return;
    caps[current].classList.remove("is-current");
    caps.forEach((c, k) => c.classList.toggle("is-past", k < i));
    caps[i].classList.add("is-current");
    current = i;
  }
  body.innerHTML = ENVELOPE;
  const far = root.querySelector<HTMLElement>(".street__far")!;
  far.innerHTML = skylineSvg();
  const title = root.querySelector<HTMLElement>(".street__title")!;

  const wins: SVGRectElement[][] = [];
  const pools: HTMLElement[] = [];
  stops.forEach((stop, i) => {
    const b = BUILDINGS[i];
    const art = stop.querySelector<HTMLElement>(".stop__art")!;
    art.innerHTML = buildingSvg(b);
    art.style.setProperty("--w", String(b.w));
    art.style.setProperty("--h", String(b.h));
    art.style.setProperty("--door", String(b.door / b.w));
    stop.style.setProperty("--doorU", String(b.door));
    stop.style.setProperty("--w", String(b.w));
    stop.querySelector<HTMLElement>(".stop__props")!.innerHTML = propsSvg(i);
    wins.push(Array.from(art.querySelectorAll<SVGRectElement>(".w")).sort((a, c) => +a.dataset.w! - +c.dataset.w!));
    pools.push(stop.querySelector<HTMLElement>(".stop__pool")!);
  });

  /* ---------- geometry ---------- */
  let doors: number[] = [];
  let doorY = 0;
  let arc = 0;
  let maxShift = 0;
  let follow = 0.42;
  let k = 1;
  function measure() {
    k = parseFloat(getComputedStyle(root!).getPropertyValue("--k")) || 1;
    gsap.set(track, { x: 0 });
    const tr = track.getBoundingClientRect();
    doors = stops.map((s) => {
      const art = s.querySelector<HTMLElement>(".stop__art")!;
      const r = art.getBoundingClientRect();
      const f = parseFloat(art.style.getPropertyValue("--door"));
      return r.left - tr.left + r.width * f;
    });
    const g = root!.querySelector<HTMLElement>(".street__ground")!.getBoundingClientRect();
    doorY = g.top - tr.top - 30 * k;
    arc = Math.min(300 * k, (g.top - tr.top) * 0.5);
    maxShift = Math.max(0, track.scrollWidth - window.innerWidth);
    follow = window.innerWidth < 761 ? 0.5 : 0.42;
  }

  /* ---------- the timeline as a function of t ---------- */
  const N = stops.length;
  const A0 = 0.07;
  const SPAN = (0.95 - A0) / (N - 1);
  const arrive = (i: number) => A0 + i * SPAN;
  const HOLD = 0.06;

  function envelopeAt(t: number) {
    if (t <= A0) {
      // first approach: comes in from the left, descending onto the first door
      const u = inOut(clamp01(t / A0));
      const x0 = Math.min(doors[0] - 260 * k, -120);
      return { x: lerp(x0, doors[0], u), y: doorY - (1 - u) * arc * 0.8, lift: 1 - u };
    }
    for (let i = 0; i < N - 1; i++) {
      const a = arrive(i);
      const d = a + HOLD;
      const b = arrive(i + 1);
      if (t <= d) return { x: doors[i], y: doorY, lift: 0 };
      if (t <= b) {
        const u = (t - d) / (b - d);
        const e = inOut(u);
        const h = Math.sin(Math.PI * u);
        return { x: lerp(doors[i], doors[i + 1], e), y: doorY - h * arc, lift: h };
      }
    }
    return { x: doors[N - 1], y: doorY, lift: 0 };
  }

  let last = { x: 0, y: 0 };
  function render(t: number) {
    const p = envelopeAt(t);
    // the camera follows the envelope, held inside the street's ends
    const shift = Math.min(maxShift, Math.max(0, p.x - window.innerWidth * follow));
    gsap.set(track, { x: -shift, force3D: true });
    // the far rooftops drift at under half the speed: depth without a second street
    gsap.set(far, { x: -shift * 0.4, force3D: true });
    // the heading has been read by the time the street gets going; it steps back for the tall buildings
    const tf = clamp01((t - 0.1) / 0.08);
    title.style.opacity = (1 - tf).toFixed(3);
    title.style.transform = `translateY(${(-16 * tf).toFixed(1)}px)`;
    const dx = p.x - last.x;
    const dy = p.y - last.y;
    const tilt = Math.abs(dx) + Math.abs(dy) > 0.5 ? Math.max(-22, Math.min(22, (Math.atan2(dy, Math.abs(dx) + 0.001) * 180) / Math.PI / 2.2)) : 0;
    last = { x: p.x, y: p.y };
    gsap.set(body, { x: p.x, y: p.y, rotation: tilt + Math.sin(t * 60) * 2 * p.lift, xPercent: -50, yPercent: -60 });
    gsap.set(cpool, { x: p.x, opacity: 0.85 - p.lift * 0.6, scale: 1 - p.lift * 0.45, xPercent: -50 });

    stops.forEach((stop, i) => {
      const f = clamp01((t - arrive(i) + 0.005) / 0.085);
      const list = wins[i];
      const lit = Math.round(f * list.length);
      for (let k = 0; k < list.length; k++) list[k].classList.toggle("on", k < lit);
      pools[i].style.opacity = (f * 0.9).toFixed(3);
      stop.classList.toggle("is-lit", f > 0);
    });
    // the caption switches as the envelope sets off for a building, so the words lead the picture
    let c = 0;
    for (let i = 1; i < N; i++) if (t >= arrive(i) - SPAN * 0.55) c = i;
    setCurrent(c);
  }

  /* ---------- reduced motion: everything lit, nothing moves ---------- */
  if (reduce) {
    root.classList.add("street--still");
    wins.flat().forEach((w) => w.classList.add("on"));
    stops.forEach((s) => s.classList.add("is-lit"));
    pools.forEach((p) => (p.style.opacity = "0.9"));
    caps.forEach((c) => c.classList.add("is-current"));
    return;
  }

  measure();
  let raw = 0;
  let ts = 0;
  let vel = 0;
  let visible = false;
  ScrollTrigger.create({
    trigger: root,
    start: "top top",
    end: () => `+=${Math.round(maxShift * 1.5 + window.innerHeight * 0.6)}`,
    pin: true,
    invalidateOnRefresh: true,
    onRefreshInit: () => {
      measure();
    },
    onRefresh: () => measure(),
    onUpdate: (self) => (raw = self.progress),
  });
  new IntersectionObserver(([e]) => (visible = e.isIntersecting), { rootMargin: "100px" }).observe(root);

  render(0);
  gsap.ticker.add((_t, deltaMs) => {
    const dt = Math.min(deltaMs / 1000, 1 / 20);
    // the same heavy spring as the hero camera
    const omega = 5;
    vel += (omega * omega * (raw - ts) - 2 * omega * vel) * dt;
    ts += vel * dt;
    if (ts < raw - 0.04) ts = raw - 0.04;
    if (ts > raw + 0.04) ts = raw + 0.04;
    if (visible) render(clamp01(ts));
  });

  return { debug: () => ({ raw, ts }), settle: () => ((ts = raw), (vel = 0), render(raw)) };
}
