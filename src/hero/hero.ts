import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type { TownScene } from "./scene";
import { media } from "../lib/media";

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const ss = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/** Windows of hero progress in which each orbit line is on screen. */
const LINE_WINDOWS: Record<string, [number, number, number, number]> = {
  a: [0.15, 0.2, 0.29, 0.33],
  b: [0.33, 0.38, 0.47, 0.51],
};

export interface HeroHandle {
  /** raw pin distance in px, used by debug tooling */
  pinDistance: () => number;
  /** jump the smoothed progress to the raw value (for screenshots) */
  settle: () => void;
  debug: () => unknown;
}

export function initHero({ reduce }: { reduce: boolean }): HeroHandle {
  const hero = document.querySelector<HTMLElement>(".hero")!;
  const stage = hero.querySelector<HTMLElement>(".hero__stage")!;
  const canvas = hero.querySelector<HTMLCanvasElement>(".hero__canvas")!;
  const wash = hero.querySelector<HTMLElement>(".hero__wash")!;
  const nav = document.querySelector<HTMLElement>(".nav")!;
  const lines = [...hero.querySelectorAll<HTMLElement>(".hero__line")];
  const mobile = window.matchMedia("(max-width: 760px)").matches;
  const pinScreens = mobile ? 3 : 4;
  const pinDistance = () => window.innerHeight * pinScreens;

  let raw = 0; // scroll progress through the pin
  let ps = 0; // smoothed progress (the camera's "heavy" progress)
  let vel = 0;
  let visible = true;
  let scene: TownScene | null = null;
  let paper = false;

  /* ---------- DOM state driven by smoothed progress ---------- */
  function applyDom(p: number) {
    const copy = 1 - ss(0.035, 0.12, p);
    hero.style.setProperty("--copy", copy.toFixed(3));
    hero.style.setProperty("--copy-y", `${(-36 * (1 - copy)).toFixed(1)}px`);
    hero.classList.toggle("copy-hidden", copy < 0.01);

    let lineVis = 0;
    for (const el of reduce ? [] : lines) {
      const [a0, a1, b0, b1] = LINE_WINDOWS[el.dataset.line!];
      const inn = ss(a0, a1, p);
      const out = ss(b0, b1, p);
      const v = inn * (1 - out);
      lineVis = Math.max(lineVis, v);
      el.style.opacity = v.toFixed(3);
      el.style.clipPath = `inset(0 0 ${((1 - inn) * 100).toFixed(1)}% 0)`;
      el.style.transform = `translate3d(0, ${(-18 * out).toFixed(1)}px, 0)`;
    }

    const washOpacity = ss(0.84, 0.88, p); // the lantern's light, once we're inside the tunnel
    const solid = ss(0.875, 0.91, p);
    if (scene) {
      const h = scene.holeOnScreen();
      const wr = h.r; // the glow belongs to the hole, so it grows with it
      wash.style.setProperty("--wx", `${h.x.toFixed(1)}px`);
      wash.style.setProperty("--wy", `${h.y.toFixed(1)}px`);
      wash.style.setProperty("--wr", `${Math.min(wr, 40000).toFixed(1)}px`);
    } else {
      // no 3D: the light opens from the middle of the screen
      const w = stage.clientWidth;
      const hh = stage.clientHeight;
      wash.style.setProperty("--wx", `${w / 2}px`);
      wash.style.setProperty("--wy", `${hh / 2}px`);
      wash.style.setProperty("--wr", `${(Math.hypot(w, hh) * (0.15 + ss(0.8, 0.9, p))).toFixed(1)}px`);
    }
    wash.style.setProperty("--wash", washOpacity.toFixed(3));
    wash.style.setProperty("--solid", solid.toFixed(3));
    hero.style.setProperty("--scrim", (Math.max(copy, lineVis * 0.85) * (1 - washOpacity)).toFixed(3));

    // once the lantern light fills the screen, everything behind the canvas is paper too, so a
    // frame where the canvas has not redrawn yet (fast scroll back out of paper) never shows forest
    document.documentElement.classList.toggle("on-paper", washOpacity > 0.5);
    const nowPaper = solid >= 0.999;
    if (nowPaper !== paper) {
      paper = nowPaper;
      hero.classList.toggle("is-paper", paper);
    }
    // the nav steps aside for the fly-through and comes back in ink on paper
    const navO = 1 - ss(0.56, 0.62, p) + ss(0.86, 0.9, p);
    nav.style.opacity = navO.toFixed(3);
    nav.style.visibility = navO < 0.01 ? "hidden" : "";
    const past = p > 0.97;
    // once past, the section under the nav decides its colour (see main.ts)
    if (!past) nav.dataset.theme = p > 0.78 ? "light" : "dark";
    nav.classList.toggle("is-past", past);
  }

  /** critically damped spring: the camera has weight, but never lags far behind */
  function spring(deltaMs: number) {
    const dt = Math.min(deltaMs / 1000, 1 / 20);
    const omega = 4.2;
    vel += (omega * omega * (raw - ps) - 2 * omega * vel) * dt;
    ps += vel * dt;
    // bounded lag: when the pin releases (raw = 1) the screen is already paper
    if (ps < raw - 0.05) ps = raw - 0.05;
    if (ps > raw + 0.05) ps = raw + 0.05;
    ps = clamp01(ps);
    return dt;
  }

  /* ---------- 3D ---------- */
  const boot = async () => {
    try {
      const { TownScene } = await import("./scene");
      scene = new TownScene(canvas, { mobile, bloom: !mobile, reducedMotion: reduce });
      if (!scene.renderer.getContext()) throw new Error("no context");
    } catch (err) {
      console.warn("[brisq] WebGL unavailable, showing the illustration.", err);
      document.documentElement.classList.add("no-webgl");
      scene = null;
      // the illustration still hands over to paper on the same timeline
      if (!reduce) gsap.ticker.add((_t, deltaMs) => (spring(deltaMs), applyDom(ps)));
      return;
    }
    const resize = () => {
      scene!.resize(stage.clientWidth, stage.clientHeight);
      // keep at least 24px between the buttons and the top of the b on the opening view
      const actions = hero.querySelector<HTMLElement>(".hero__actions");
      if (actions && mobile) scene!.setClearTop(actions.getBoundingClientRect().bottom - stage.getBoundingClientRect().top + 24);
      if (reduce) {
        scene!.update(0, 0, false);
        scene!.render();
      }
    };
    new ResizeObserver(resize).observe(stage);
    resize();

    if (reduce) {
      scene.seedStill();
      scene.render();
      requestAnimationFrame(() => hero.classList.add("is-ready"));
      return;
    }

    window.addEventListener(
      "pointermove",
      (e) => {
        if (e.pointerType === "touch") return;
        scene?.setMouse((e.clientX / window.innerWidth) * 2 - 1, -((e.clientY / window.innerHeight) * 2 - 1));
      },
      { passive: true },
    );

    new IntersectionObserver((entries) => (visible = entries[0].isIntersecting), { rootMargin: "100px" }).observe(hero);

    let first = true;
    gsap.ticker.add((_t, deltaMs) => {
      if (!scene) return;
      const dt = spring(deltaMs);

      if (!visible || media.playing) return; // off screen, or the demo video is playing
      scene.update(ps, dt, true); // camera + bookkeeping are cheap; keep them current
      applyDom(ps);
      if (paper) return; // the screen is solid paper: nothing to draw
      scene.render();
      if (first) {
        first = false;
        hero.classList.add("is-ready");
      }
    });
  };

  // let the headline paint first, then bring in the scene
  requestAnimationFrame(() => setTimeout(boot, 0));

  /* ---------- scroll ---------- */
  if (!reduce) {
    ScrollTrigger.create({
      trigger: hero,
      start: "top top",
      end: () => `+=${pinDistance()}`,
      pin: true,
      pinSpacing: true,
      invalidateOnRefresh: true,
      onUpdate: (self) => (raw = self.progress),
    });
  } else {
    applyDom(0);
    // no fly-through: the nav simply turns to ink once the forest has scrolled away
    const navStrip = () => `0px 0px -${Math.max(0, window.innerHeight - 76)}px 0px`;
    new IntersectionObserver(
      ([e]) => {
        const past = !e.isIntersecting;
        if (!past) nav.dataset.theme = "dark";
        nav.classList.toggle("is-past", past);
      },
      { rootMargin: navStrip() },
    ).observe(hero);
  }

  return {
    pinDistance,
    settle: () => {
      ps = raw;
      vel = 0;
    },
    debug: () => ({ raw, ps, visible, paper, cam: scene?.camera.position.toArray() }),
  };
}
