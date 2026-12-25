import { media } from "../lib/media";
import gsap from "gsap";

/**
 * The ending: the same town as the hero, at sunrise. It reuses the hero's scene with the
 * "sunrise" palette (pale sky, cream houses, a forest-green b, one low sun for long shadows).
 * The scene is only built when the section gets near, and only renders while it is on screen.
 * Scroll turns the camera a little, so the payoff still answers the visitor.
 */
export function initClosing({ reduce }: { reduce: boolean }) {
  const found = document.querySelector<HTMLElement>("#close");
  if (!found) return;
  const root: HTMLElement = found;
  const stage = root.querySelector<HTMLElement>(".close__stage")!;
  const canvas = root.querySelector<HTMLCanvasElement>(".close__canvas")!;
  const year = document.querySelector<HTMLElement>("[data-year]");
  if (year) year.textContent = String(new Date().getFullYear());

  // the closing scene is one screen minus the footer, so both fit together at the bottom
  const foot = document.querySelector<HTMLElement>(".foot");
  if (foot) {
    const setFoot = () => document.documentElement.style.setProperty("--foot-h", `${foot.offsetHeight}px`);
    new ResizeObserver(setFoot).observe(foot);
    setFoot();
  }

  let scene: import("../hero/scene").TownScene | null = null;
  let visible = false;
  let started = false;

  const progress = () => {
    // -1 as the section enters from below, 1 as it leaves at the top
    const r = root.getBoundingClientRect();
    const span = window.innerHeight + r.height;
    return Math.max(-1, Math.min(1, ((window.innerHeight - r.top) / span) * 2 - 1));
  };

  async function boot() {
    started = true;
    try {
      const { TownScene } = await import("../hero/scene");
      const mobile = window.matchMedia("(max-width: 760px)").matches;
      scene = new TownScene(canvas, { mobile, bloom: false, reducedMotion: reduce, palette: "sunrise" });
      if (!scene.renderer.getContext()) throw new Error("no context");
    } catch (err) {
      console.warn("[brisq] WebGL unavailable for the closing scene, showing the illustration.", err);
      scene = null;
      root.classList.add("is-fallback");
      return;
    }
    const resize = () => {
      scene!.resize(stage.clientWidth, stage.clientHeight);
      draw(0);
    };
    new ResizeObserver(resize).observe(stage);
    resize();
    root.classList.add("is-ready");
  }

  function draw(dt: number) {
    if (!scene) return;
    scene.setDrift(reduce ? 0 : progress());
    scene.update(0, dt, false);
    scene.render();
  }

  new IntersectionObserver(
    (entries) => {
      visible = entries[0].isIntersecting;
      if (visible) {
        if (!started) boot();
        else if (reduce) draw(0);
      }
    },
    // build a screen early so the town is ready when it scrolls in
    { rootMargin: "100% 0px 100% 0px" },
  ).observe(root);

  // a second, tight observer decides when frames are actually drawn
  let onScreen = false;
  new IntersectionObserver((entries) => (onScreen = entries[0].isIntersecting)).observe(root);

  if (reduce) return;
  // nothing in the morning scene moves by itself, so a frame is drawn only when the scroll moves it
  let last = NaN;
  gsap.ticker.add((_t, deltaMs) => {
    if (!onScreen || !scene || media.playing) return;
    const p = progress();
    if (Math.abs(p - last) < 0.0004) return;
    last = p;
    draw(Math.min(deltaMs / 1000, 1 / 20));
  });
}
