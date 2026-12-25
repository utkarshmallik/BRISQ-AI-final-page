import gsap from "gsap";
import { media } from "../lib/media";

/**
 * "Watch Realtor Engine handle a lead." A building front at night whose biggest window is the
 * video. On the way in (once, no pin) the small windows light one by one and a roller blind
 * goes up. The video then plays, with sound, while at least half of it is on screen (muted only
 * until the first tap or key press if the browser refuses sound), and pauses when
 * it leaves. Controls sit under the window, so they never cover the burned-in captions.
 */

const fmt = (s: number) => {
  const t = Math.max(0, Math.floor(s || 0));
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`;
};

type FsVideo = HTMLVideoElement & { webkitEnterFullscreen?: () => void };

export interface VideoHandle {
  /** for screenshots: put the blind at a given openness (0 closed, 1 open) */
  blindAt: (p: number) => void;
}

export function initVideo({ reduce }: { reduce: boolean }): VideoHandle | undefined {
  const found = document.querySelector<HTMLElement>("[data-video]");
  if (!found) return;
  const root: HTMLElement = found;
  const section = root.closest<HTMLElement>("section") ?? root;
  const screen = root.querySelector<HTMLElement>(".vid__screen")!;
  const video = root.querySelector<FsVideo>(".vid__video")!;
  const blind = root.querySelector<HTMLElement>(".vid__blind")!;
  const big = root.querySelector<HTMLButtonElement>(".vid__big")!;
  const end = root.querySelector<HTMLElement>(".vid__end")!;
  const btnPlay = root.querySelector<HTMLButtonElement>('[data-act="play"]')!;
  const btnMute = root.querySelector<HTMLButtonElement>('[data-act="mute"]')!;
  const btnFs = root.querySelector<HTMLButtonElement>('[data-act="fs"]')!;
  const btnSound = root.querySelector<HTMLButtonElement>('[data-act="sound"]')!;
  const btnAgain = root.querySelector<HTMLButtonElement>('[data-act="again"]')!;
  const seek = root.querySelector<HTMLInputElement>(".vid__seek")!;
  const cur = root.querySelector<HTMLElement>("[data-cur]")!;
  const dur = root.querySelector<HTMLElement>("[data-dur]")!;
  const poster = root.querySelector<HTMLImageElement>(".vid__poster")!;
  const windows = Array.from(root.querySelectorAll<HTMLElement>(".vw"));

  poster.addEventListener("error", () => poster.classList.add("is-missing"));

  let loaded = false;
  let blindUp = reduce;
  let halfVisible = false;
  let userPaused = false;
  let ended = false;
  let seeking = false;
  /** the visitor wants sound unless they press mute */
  let wantSound = true;
  /** the browser refused sound, so it is playing muted until the visitor's next tap or key */
  let mutedByBrowser = false;

  /* ---------- load nothing but the poster until we're close ---------- */
  function load() {
    if (loaded) return;
    loaded = true;
    const phone = window.matchMedia("(max-width: 760px)").matches;
    video.src = phone ? video.dataset.srcSd! : video.dataset.srcHd!;
    video.preload = "metadata";
  }
  const near = new IntersectionObserver(
    (e) => {
      if (!e.some((x) => x.isIntersecting)) return;
      near.disconnect();
      load();
    },
    { rootMargin: "60% 0px" },
  );
  near.observe(screen);

  /* ---------- state → DOM ---------- */
  function sync() {
    const playing = !video.paused && !video.ended;
    root.classList.toggle("is-playing", playing);
    btnPlay.setAttribute("aria-label", playing ? "Pause" : "Play");
    btnPlay.classList.toggle("is-on", playing);
    btnMute.setAttribute("aria-label", video.muted ? "Unmute" : "Mute");
    btnMute.classList.toggle("is-on", !video.muted);
    end.hidden = !ended;
    root.classList.toggle("is-ended", ended);
    // the big button: when the visitor has to start it (reduced motion, autoplay blocked, or paused)
    big.hidden = playing || ended || !blindUp || (!userPaused && !reduce && !root.classList.contains("is-blocked"));
    root.classList.toggle("is-started", video.currentTime > 0 || playing);
    media.playing = playing;
  }

  function time() {
    const d = isFinite(video.duration) && video.duration > 0 ? video.duration : 48;
    seek.max = String(Math.round(d * 10));
    if (!seeking) seek.value = String(Math.round(video.currentTime * 10));
    seek.style.setProperty("--p", String(+seek.value / +seek.max || 0));
    cur.textContent = fmt(video.currentTime);
    dur.textContent = fmt(d);
    seek.setAttribute("aria-valuetext", `${fmt(video.currentTime)} of ${fmt(d)}`);
  }

  const blocked = () => {
    // the browser refused even a muted start (low-power mode, data saver): offer a play button
    root.classList.add("is-blocked");
    sync();
  };

  function play(sound: boolean, fromStart = false, fallBackToMuted = false) {
    load();
    if (fromStart) video.currentTime = 0;
    video.muted = !sound;
    if (sound) mutedByBrowser = false;
    ended = false;
    userPaused = false;
    const p = video.play();
    if (p)
      p.catch(() => {
        if (!sound || !fallBackToMuted) return blocked();
        // browsers only allow sound after the visitor has tapped or pressed a key on the page;
        // until then it plays muted, and the next tap or key turns the sound on
        video.muted = true;
        mutedByBrowser = true;
        video.play()?.catch(blocked);
        sync();
      });
    sync();
  }

  function autoplay() {
    if (reduce || !blindUp || !halfVisible || userPaused || ended) return;
    if (!video.paused) return;
    play(wantSound, false, true); // with sound, unless the visitor muted it
  }

  // the first tap or key press anywhere is the permission browsers wait for
  const unlock = (e: Event) => {
    if (!mutedByBrowser || !wantSound) return;
    if ((e.target as Element | null)?.closest?.('[data-act="mute"]')) return; // the mute button decides for itself
    mutedByBrowser = false;
    video.muted = false;
    sync();
  };
  window.addEventListener("pointerdown", unlock, { capture: true });
  window.addEventListener("keydown", unlock, { capture: true });

  /* ---------- watchers ---------- */
  const watch = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        halfVisible = e.intersectionRatio >= 0.5;
        if (!e.isIntersecting && !video.paused) {
          video.pause(); // leaving the screen is not the visitor pausing
        }
        if (halfVisible) autoplay();
      }
    },
    { threshold: [0, 0.5] },
  );
  watch.observe(screen);

  video.addEventListener("play", sync);
  video.addEventListener("pause", sync);
  video.addEventListener("volumechange", sync);
  video.addEventListener("timeupdate", time);
  video.addEventListener("loadedmetadata", time);
  video.addEventListener("ended", () => {
    ended = true;
    sync();
  });
  video.addEventListener("error", () => root.classList.add("is-error"));

  /* ---------- controls ---------- */
  btnSound.addEventListener("click", () => play(true, true));
  btnAgain.addEventListener("click", () => {
    play(true, true);
    btnPlay.focus({ preventScroll: true });
  });
  big.addEventListener("click", () => play(video.currentTime === 0 ? true : !video.muted));
  btnPlay.addEventListener("click", () => {
    if (ended) return play(true, true);
    if (video.paused) play(!video.muted);
    else {
      userPaused = true;
      video.pause();
    }
  });
  btnMute.addEventListener("click", () => {
    video.muted = !video.muted;
    wantSound = !video.muted;
    mutedByBrowser = false;
    sync();
  });
  // a tap on the picture itself pauses or resumes
  video.addEventListener("click", () => btnPlay.click());

  seek.addEventListener("input", () => {
    seeking = true;
    load();
    video.currentTime = +seek.value / 10;
    if (ended && video.currentTime < (video.duration || 48) - 0.2) {
      ended = false;
      sync();
    }
    time();
  });
  seek.addEventListener("change", () => (seeking = false));

  btnFs.addEventListener("click", () => {
    load();
    if (document.fullscreenElement) return void document.exitFullscreen();
    if (video.requestFullscreen) video.requestFullscreen().catch(() => {});
    else video.webkitEnterFullscreen?.();
  });
  document.addEventListener("fullscreenchange", () => {
    // in full screen the browser's own controls take over; back in the window, ours do
    video.controls = document.fullscreenElement === video;
  });

  /* ---------- the reveal: windows light, the blind goes up (once) ---------- */
  const order = windows.map((w, i) => ({ w, k: (i * 7) % windows.length })).sort((a, b) => a.k - b.k).map((o) => o.w);
  const blindTl = gsap.timeline({ paused: true }).fromTo(blind, { yPercent: 0 }, { yPercent: -100, duration: 1.7, ease: "heavy" });

  if (reduce) {
    windows.forEach((w) => w.classList.add("on"));
    root.classList.add("is-open");
    blind.style.display = "none";
  } else {
    const reveal = new IntersectionObserver(
      (e) => {
        if (!e.some((x) => x.isIntersecting)) return;
        reveal.disconnect();
        load();
        const tl = gsap.timeline();
        order.forEach((w, i) => tl.add(() => w.classList.add("on"), 0.05 + i * 0.11));
        tl.add(() => root.classList.add("is-lit"), 0.2);
        tl.add(() => {
          blindTl.play(0);
        }, 0.55);
        tl.add(() => {
          blindUp = true;
          root.classList.add("is-open");
          sync();
          autoplay();
        }, 0.55 + 1.7);
      },
      { threshold: 0.3 },
    );
    reveal.observe(screen);
  }
  section.classList.add("vid--ready");
  sync();
  time();

  return {
    blindAt: (p: number) => {
      blindTl.progress(p).pause();
      windows.forEach((w, i) => w.classList.toggle("on", p > 0 && i < Math.ceil(windows.length * Math.min(1, p * 1.6 + 0.2))));
    },
  };
}
