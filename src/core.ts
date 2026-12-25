import "@fontsource/young-serif/400.css";
import "@fontsource-variable/schibsted-grotesk/wght.css";
import "lenis/dist/lenis.css";
import "./styles/base.css";
import "./styles/nav.css";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { CustomEase } from "gsap/CustomEase";
import Lenis from "lenis";

/**
 * Start-up shared by both pages: easing curves, smooth scrolling, the nav (its colour, the
 * mobile menu, the current page), in-page links and re-measuring pins when the page grows.
 */

gsap.registerPlugin(ScrollTrigger, CustomEase);

/* House easing curves — nothing on the site uses GSAP's defaults. */
CustomEase.create("heavy", "M0,0 C0.3,0 0.08,1 1,1");
CustomEase.create("paper", "M0,0 C0.24,0.9 0.36,1.08 0.62,1.02 0.8,0.98 0.9,1 1,1");
CustomEase.create("settle", "M0,0 C0.16,0.84 0.24,1 1,1");
/* Paper has weight: it lifts slowly, swings, then settles with a hair of overshoot. */
CustomEase.create("unfold", "M0,0 C0.3,0.02 0.32,0.86 0.6,0.99 0.74,1.012 0.86,1.003 1,1");
CustomEase.create("fold", "M0,0 C0.42,0 0.3,1 1,1");
gsap.defaults({ ease: "settle", duration: 0.8 });

export const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
if (reduce) document.documentElement.classList.add("reduce");

export let lenis: Lenis | null = null;
if (!reduce) {
  lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 0.9, touchMultiplier: 1.2 });
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((t) => lenis!.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}

export const scrollToY = (y: number) =>
  lenis ? lenis.scrollTo(y, { duration: 1.3, easing: (t) => 1 - Math.pow(1 - t, 3) }) : window.scrollTo({ top: y, behavior: reduce ? "auto" : "smooth" });

const samePage = (path: string) => path.replace(/index\.html$/, "").replace(/\/?$/, "/") === location.pathname.replace(/index\.html$/, "").replace(/\/?$/, "/");

/** Scroll to a section's headline, clear of the fixed nav. */
function goTo(hash: string, instant = false) {
  const target = hash === "" || hash === "#top" ? 0 : document.querySelector<HTMLElement>(hash);
  if (target === null) return false;
  const heading = target === 0 ? null : target.querySelector<HTMLElement>("h2") ?? target;
  const navH = document.querySelector<HTMLElement>(".nav")!.offsetHeight;
  if (lenis && !instant) {
    lenis.scrollTo(heading ?? 0, { offset: -(navH + 48), duration: target === 0 ? 1.6 : 2.6, easing: (t) => 1 - Math.pow(1 - t, 3.2) });
  } else {
    const y = heading ? heading.getBoundingClientRect().top + window.scrollY - (navH + 48) : 0;
    if (lenis) lenis.scrollTo(y, { immediate: true });
    else window.scrollTo({ top: y, behavior: instant || reduce ? "auto" : "smooth" });
  }
  if (target !== 0) target.setAttribute("tabindex", "-1"), target.focus({ preventScroll: true });
  return true;
}

export function initCore() {
  const nav = document.querySelector<HTMLElement>(".nav")!;

  /* the page we're on is marked in the nav */
  document.querySelectorAll<HTMLAnchorElement>(".nav__links a, .menu__links a").forEach((a) => {
    const u = new URL(a.href);
    if (!u.hash && samePage(u.pathname)) a.setAttribute("aria-current", "page");
  });

  /* ---------- mobile menu ---------- */
  const menu = document.querySelector<HTMLElement>("#menu")!;
  const openBtn = nav.querySelector<HTMLButtonElement>(".nav__menu")!;
  const closeBtn = menu.querySelector<HTMLButtonElement>(".menu__close")!;
  const focusables = () => Array.from(menu.querySelectorAll<HTMLElement>("a, button"));
  let isOpen = false;
  function openMenu() {
    if (isOpen) return;
    isOpen = true;
    menu.hidden = false;
    openBtn.setAttribute("aria-expanded", "true");
    document.documentElement.classList.add("menu-open");
    lenis?.stop();
    const links = menu.querySelectorAll<HTMLElement>(".menu__links a, .menu__cta");
    if (!reduce) {
      gsap.fromTo(menu, { clipPath: "inset(0 0 100% 0)" }, { clipPath: "inset(0 0 0% 0)", duration: 0.7, ease: "heavy" });
      gsap.fromTo(links, { y: 26, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, stagger: 0.06, delay: 0.18, ease: "settle" });
    }
    requestAnimationFrame(() => menu.querySelector<HTMLElement>(".menu__links a")?.focus());
  }
  function closeMenu(restoreFocus = true) {
    if (!isOpen) return;
    isOpen = false;
    openBtn.setAttribute("aria-expanded", "false");
    document.documentElement.classList.remove("menu-open");
    lenis?.start();
    const done = () => {
      menu.hidden = true;
      if (restoreFocus) openBtn.focus({ preventScroll: true });
    };
    if (reduce) done();
    else gsap.to(menu, { clipPath: "inset(0 0 100% 0)", duration: 0.45, ease: "fold", onComplete: done });
  }
  openBtn.addEventListener("click", openMenu);
  closeBtn.addEventListener("click", () => closeMenu());
  document.addEventListener("keydown", (e) => {
    if (!isOpen) return;
    if (e.key === "Escape") return closeMenu();
    if (e.key === "Tab") {
      const f = focusables();
      const i = f.indexOf(document.activeElement as HTMLElement);
      if (e.shiftKey && i <= 0) (e.preventDefault(), f[f.length - 1].focus());
      else if (!e.shiftKey && i === f.length - 1) (e.preventDefault(), f[0].focus());
    }
  });
  window.matchMedia("(min-width: 1001px)").addEventListener("change", (m) => m.matches && closeMenu(false));

  /* ---------- links to a section on this page scroll there; others navigate ---------- */
  document.querySelectorAll<HTMLAnchorElement>("a[href]").forEach((a) => {
    const raw = a.getAttribute("href")!;
    if (!raw.startsWith("#") && !raw.startsWith("/")) return;
    a.addEventListener("click", (e) => {
      const u = new URL(a.href);
      if (!samePage(u.pathname)) return;
      if (raw !== "/" && !u.hash) return;
      const wasOpen = isOpen;
      if (wasOpen) closeMenu(false);
      e.preventDefault();
      // let the menu get out of the way before the page moves
      setTimeout(() => goTo(u.hash), wasOpen ? 120 : 0);
      if (u.hash && u.hash !== "#top") history.replaceState(null, "", u.hash);
    });
  });

  /* arriving with a #section (from the other page): land on it once the pins are measured */
  if (location.hash.length > 1) {
    const hash = location.hash;
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    window.addEventListener("load", () => {
      ScrollTrigger.refresh();
      requestAnimationFrame(() => goTo(hash, true));
    });
  }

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
      } else if (heroEl.classList.contains("hero--still")) {
        nav.classList.remove("is-past");
        nav.dataset.theme = "dark";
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
}
