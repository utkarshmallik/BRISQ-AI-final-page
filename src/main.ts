import "@fontsource/young-serif/400.css";
import "@fontsource-variable/schibsted-grotesk/wght.css";
import "lenis/dist/lenis.css";
import "./styles/base.css";
import "./styles/hero.css";
import "./styles/demo.css";
import "./styles/street.css";
import "./styles/dashboard.css";
import "./styles/appointments.css";
import "./styles/pricing.css";
import "./styles/founder.css";
import "./styles/closing.css";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { CustomEase } from "gsap/CustomEase";
import Lenis from "lenis";
import { initHero } from "./hero/hero";
import { initDemo } from "./demo/demo";
import { initStreet } from "./street/street";
import { initDashboard } from "./dashboard/dashboard";
import { initAppointments } from "./sections/appointments";
import { initPricing } from "./sections/pricing";
import { initFounder } from "./sections/founder";
import { initClosing } from "./sections/closing";

gsap.registerPlugin(ScrollTrigger, CustomEase);

/* House easing curves — nothing on the site uses GSAP's defaults. */
CustomEase.create("heavy", "M0,0 C0.3,0 0.08,1 1,1");
CustomEase.create("paper", "M0,0 C0.24,0.9 0.36,1.08 0.62,1.02 0.8,0.98 0.9,1 1,1");
CustomEase.create("settle", "M0,0 C0.16,0.84 0.24,1 1,1");
/* Paper has weight: it lifts slowly, swings, then settles with a hair of overshoot. */
CustomEase.create("unfold", "M0,0 C0.3,0.02 0.32,0.86 0.6,0.99 0.74,1.012 0.86,1.003 1,1");
CustomEase.create("fold", "M0,0 C0.42,0 0.3,1 1,1");
gsap.defaults({ ease: "settle", duration: 0.8 });

const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
if (reduce) document.documentElement.classList.add("reduce");

let lenis: Lenis | null = null;
if (!reduce) {
  lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 0.9, touchMultiplier: 1.2 });
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((t) => lenis!.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}

const hero = initHero({ reduce });

const street = initStreet({ reduce });
initDashboard({ reduce });
initAppointments({ reduce });
initPricing({ reduce });
initFounder({ reduce });
initClosing({ reduce });

/* the demo grows as letters arrive, and the dashboard settles once fonts load: when the page's
   height changes, pinned sections below must re-measure where they start, or they pin late */
{
  const main = document.querySelector("main")!;
  let lastH = main.offsetHeight;
  let t = 0;
  new ResizeObserver(() => {
    const h = main.offsetHeight;
    if (Math.abs(h - lastH) < 2) return;
    lastH = h;
    clearTimeout(t);
    t = window.setTimeout(() => {
      ScrollTrigger.refresh();
      lastH = main.offsetHeight;
    }, 180);
  }).observe(main);
}

/* past the hero, the nav takes the colour of whichever section is under it */
{
  const nav = document.querySelector<HTMLElement>(".nav")!;
  const zones = Array.from(document.querySelectorAll<HTMLElement>("[data-nav]"));
  const heroEl = document.querySelector<HTMLElement>(".hero")!;
  gsap.ticker.add(() => {
    const y = nav.offsetHeight * 0.5;
    // the hero stops updating once it is off screen, so a jump (an anchor, a reload mid-page)
    // can leave the nav in its hero state; once the hero is gone, it is past by definition
    if (heroEl.getBoundingClientRect().bottom <= y) {
      nav.classList.add("is-past");
      nav.style.opacity = "1";
      nav.style.visibility = "";
    }
    if (!nav.classList.contains("is-past")) return;
    for (const z of zones) {
      const r = z.getBoundingClientRect();
      if (r.top <= y && r.bottom > y) {
        if (nav.dataset.theme !== z.dataset.nav) nav.dataset.theme = z.dataset.nav!;
        return;
      }
    }
  });
}

initDemo({
  reduce,
  scrollTo: (y) => (lenis ? lenis.scrollTo(y, { duration: 1.3, easing: (t) => 1 - Math.pow(1 - t, 3) }) : window.scrollTo({ top: y, behavior: reduce ? "auto" : "smooth" })),
});

/* In-page links go through Lenis so the fly-through plays on the way down. */
document.querySelectorAll<HTMLAnchorElement>('a[href^="#"]').forEach((a) => {
  a.addEventListener("click", (e) => {
    const id = a.getAttribute("href")!;
    const target = id === "#top" ? 0 : document.querySelector<HTMLElement>(id);
    if (target === null) return;
    e.preventDefault();
    // land on the section's headline, clear of the fixed nav (and past the end of the hero pin)
    const heading = target === 0 ? null : target.querySelector<HTMLElement>("h2") ?? target;
    const navH = document.querySelector<HTMLElement>(".nav")!.offsetHeight;
    if (lenis) {
      lenis.scrollTo(heading ?? 0, { offset: -(navH + 48), duration: id === "#top" ? 1.6 : 2.6, easing: (t) => 1 - Math.pow(1 - t, 3.2) });
    } else {
      const y = heading ? heading.getBoundingClientRect().top + window.scrollY - (navH + 48) : 0;
      window.scrollTo({ top: y, behavior: reduce ? "auto" : "smooth" });
    }
    if (target !== 0) target.setAttribute("tabindex", "-1"), target.focus({ preventScroll: true });
  });
});

if (import.meta.env.DEV) {
  (window as unknown as { __brisq: unknown }).__brisq = { lenis, hero, street, ScrollTrigger };
}
