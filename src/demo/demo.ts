import gsap from "gsap";
import { LETTERS, FOLLOW_UPS, NEXT_GAP, VERTICALS, type Intent, type LetterDef } from "./script";

/**
 * "Be the lead": an example email conversation on paper.
 *
 * Each letter is real DOM text (.sheet__flat). While it moves, that text is cloned into
 * 2–3 panels hinged on CSS 3D creases. Agent letters arrive in an envelope and open as a
 * tri-fold; the lead's own notes are half-folds; the booked card opens like a card.
 * Older letters re-fold and shrink to a one-line strip that reopens on click.
 */

type Phase = "start" | "offered" | "booked";
type Bind = "name" | "greet" | "from" | "area" | "who" | "c";

interface Opts {
  reduce: boolean;
  scrollTo: (y: number) => void;
}

interface Panel {
  el: HTMLElement;
  fShade: HTMLElement;
  bShade: HTMLElement;
  side: -1 | 0 | 1; // above the anchor, the anchor, below it
  top: number;
  h: number;
  angle: number;
}

interface Rig {
  li: HTMLElement;
  body: HTMLElement;
  sheet: HTMLElement;
  flat: HTMLElement;
  fold3d: HTMLElement;
  shadow: HTMLElement;
  panels: Panel[];
  anchor: Panel;
  H: number;
  /** extra y offset, used while the sheet travels in/out of its envelope */
  lift: number;
}

const rad = (d: number) => (d * Math.PI) / 180;

export function initDemo({ reduce, scrollTo }: Opts) {
  const root = document.querySelector<HTMLElement>("#demo");
  if (!root) return;
  const stack = root.querySelector<HTMLOListElement>(".stack")!;
  const nameIn = root.querySelector<HTMLInputElement>("#lead-name")!;
  const areaIn = root.querySelector<HTMLInputElement>("#lead-area")!;
  const btnReply = root.querySelector<HTMLButtonElement>('[data-act="reply"]')!;
  const btnNext = root.querySelector<HTMLButtonElement>('[data-act="next"]')!;
  const btnReset = root.querySelector<HTMLButtonElement>('[data-act="reset"]')!;
  const replyLabel = btnReply.querySelector<HTMLElement>(".btn__label")!;
  const status = root.querySelector<HTMLElement>("[data-status]")!;
  const queue = root.querySelector<HTMLElement>("[data-queue]")!;

  let intent: Intent = "estate";
  const areaField = areaIn.closest<HTMLElement>(".field")!;
  const V = () => VERTICALS[intent];
  let phase: Phase = "start";
  let fu = 0; // follow-ups shown
  let busy = false;
  let run = 0; // bumped on Start over, so stale chains stop
  let uid = 0;
  let started = false;
  let replied = false;
  const live = new Set<gsap.core.Timeline>();
  const timeline = () => {
    const tl = gsap.timeline({ onComplete: () => void live.delete(tl) });
    live.add(tl);
    return tl;
  };

  /* ---------------- live values ---------------- */

  const vals = (): Record<Bind, string> => {
    const name = nameIn.value.trim().replace(/\s+/g, " ");
    const area = areaIn.value.trim().replace(/\s+/g, " ");
    return { name, greet: name || "there", from: name || "New lead", who: name || "the lead", c: name ? `, ${name}` : "", area: area || "your area" };
  };

  const tokens = (html: string) => {
    const v = V();
    return html
      .replaceAll("{topic}", v.topic)
      .replaceAll("{booked}", v.booked)
      .replaceAll("{agent}", v.agent)
      .replaceAll("{org}", `${v.org} (example)`)
      .replace(/\{(name|greet|from|area|who|c)\}/g, '<span data-bind="$1"></span>');
  };
  const subjectOf = (def: LetterDef) => (def.who === "card" ? V().booked : (def.re ? "Re: " : "") + V().subject);

  function bind(scope: ParentNode = root!) {
    const v = vals();
    scope.querySelectorAll<HTMLElement>("[data-bind]").forEach((el) => {
      const k = el.dataset.bind as Bind;
      if (el.textContent !== v[k]) el.textContent = v[k];
    });
    if (scope === root) syncControls();
  }

  /* ---------------- letters ---------------- */

  function render(li: HTMLElement) {
    const def = LETTERS[li.dataset.id!];
    const subject = tokens(subjectOf(def));
    const body = tokens(def.body[intent]);
    const line = li.querySelector<HTMLElement>(".letter__line")!;
    const flat = li.querySelector<HTMLElement>(".sheet__flat")!;
    const lineFrom = def.who === "agent" ? V().agent : def.who === "lead" ? '<span data-bind="from"></span>' : "Booked";
    line.innerHTML = `<span class="line__from">${lineFrom}</span><span class="line__subject">${subject}</span><span class="line__time">${def.time}</span>`;
    if (def.who === "card") {
      flat.innerHTML = `<div class="card">${body}</div>`;
    } else {
      const from = def.who === "agent" ? `${V().agent} <span class="sheet__org">${V().org} (example)</span>` : `<span data-bind="from"></span>`;
      const to = def.who === "agent" ? `to <span data-bind="who"></span>` : `to ${V().agent}, ${V().org} (example)`;
      flat.innerHTML = `
        <header class="sheet__head">
          <p class="sheet__from">${from}</p>
          <p class="sheet__time">${def.time}</p>
        </header>
        <p class="sheet__to">${to}</p>
        <h3 class="sheet__subject">${subject}</h3>
        <div class="sheet__text">${body}</div>`;
    }
    const fold = document.createElement("button");
    fold.type = "button";
    fold.className = "sheet__foldbtn";
    fold.textContent = "Fold";
    fold.setAttribute("aria-label", `Fold this ${def.who === "card" ? "card" : "email"}`);
    const creases = document.createElement("div");
    creases.className = "sheet__creases";
    creases.setAttribute("aria-hidden", "true");
    flat.append(fold, creases);
    bind(li);
    placeCreases(li);
  }

  function create(def: LetterDef) {
    const li = document.createElement("li");
    const id = `letter-${++uid}`;
    li.className = `letter letter--${def.who}`;
    li.dataset.id = def.id;
    li.innerHTML = `
      <button type="button" class="letter__line" aria-expanded="true" aria-controls="${id}" hidden></button>
      <div class="letter__body" id="${id}">
        <article class="sheet">
          <div class="sheet__shadow" aria-hidden="true"></div>
          <div class="sheet__flat"></div>
          <div class="sheet__fold3d" aria-hidden="true" hidden></div>
        </article>
      </div>`;
    render(li);
    return li;
  }

  /* ---------------- where the paper folds ---------------- */

  /**
   * Fold lines go in the gaps between lines of text, nearest to the thirds (agent letters)
   * or the middle (notes and the card), so a crease never runs through a word.
   */
  function creaseCuts(li: HTMLElement): number[] {
    const flat = li.querySelector<HTMLElement>(".sheet__flat")!;
    const H = flat.offsetHeight;
    const who = LETTERS[li.dataset.id!].who;
    const targets = who === "agent" ? [H / 3, (2 * H) / 3] : [H / 2];
    if (!H) return targets.map(Math.round);
    const top0 = flat.getBoundingClientRect().top;
    // every line of text, as [top, bottom] relative to the paper
    const lines: [number, number][] = [];
    const walk = document.createTreeWalker(flat, NodeFilter.SHOW_TEXT, {
      acceptNode: (n) => (n.textContent!.trim() && !n.parentElement!.closest(".sheet__foldbtn") ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT),
    });
    const range = document.createRange();
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      range.selectNodeContents(n);
      for (const r of range.getClientRects()) if (r.height) lines.push([r.top - top0, r.bottom - top0]);
    }
    // rule lines (the subject underline, the card divider) count as ink too
    flat.querySelectorAll<HTMLElement>(".sheet__subject, .card__meta").forEach((el) => {
      const r = el.getBoundingClientRect();
      const y = el.classList.contains("sheet__subject") ? r.bottom - top0 : r.top - top0;
      lines.push([y - 2, y + 2]);
    });
    lines.sort((a, b) => a[0] - b[0]);
    const gaps: [number, number][] = [];
    let reach = -Infinity;
    for (const [t, b] of lines) {
      // only gaps with room for the crease (about 5px of shading) plus air on both sides
      if (reach > -Infinity && t - reach >= 9) gaps.push([reach, t]);
      reach = Math.max(reach, b);
    }
    const minPanel = H * 0.18;
    const cuts: number[] = [];
    for (const target of targets) {
      let best = target, score = Infinity;
      for (const [a, b] of gaps) {
        const c = (a + b) / 2;
        if (c < minPanel || c > H - minPanel || (cuts.length && c - cuts[cuts.length - 1] < minPanel)) continue;
        // nearest to the ideal place, with a nudge toward roomier gaps
        const d = Math.abs(c - target) - (b - a) * 1.5;
        if (d < score) (score = d), (best = c);
      }
      cuts.push(Math.round(best));
    }
    return cuts;
  }

  function placeCreases(li: HTMLElement) {
    const flat = li.querySelector<HTMLElement>(".sheet__flat");
    if (!flat || li.querySelector(".letter__body")?.hasAttribute("hidden")) return;
    creaseCuts(li).forEach((c, i) => flat.style.setProperty(`--crease-${i + 1}`, `${c}px`));
  }

  // the words reflow when the width or the name changes, so the folds follow them
  const creaseRO = new ResizeObserver((entries) => {
    for (const e of entries) {
      const li = (e.target as HTMLElement).closest<HTMLElement>(".letter");
      if (li && !li.classList.contains("is-moving")) placeCreases(li);
    }
  });
  new MutationObserver((recs) => {
    for (const r of recs) r.addedNodes.forEach((n) => n instanceof HTMLElement && n.querySelectorAll(".sheet__flat").forEach((f) => creaseRO.observe(f)));
  }).observe(stack, { childList: true });

  /* ---------------- the paper rig ---------------- */

  function buildRig(li: HTMLElement, folded: boolean): Rig {
    const body = li.querySelector<HTMLElement>(".letter__body")!;
    const sheet = li.querySelector<HTMLElement>(".sheet")!;
    const flat = li.querySelector<HTMLElement>(".sheet__flat")!;
    const fold3d = li.querySelector<HTMLElement>(".sheet__fold3d")!;
    const shadow = li.querySelector<HTMLElement>(".sheet__shadow")!;
    body.hidden = false;
    gsap.set(body, { height: "auto" });
    flat.style.visibility = "";
    fold3d.replaceChildren();
    const H = flat.offsetHeight;
    const who = LETTERS[li.dataset.id!].who;
    const inner = creaseCuts(li);
    inner.forEach((c, i) => flat.style.setProperty(`--crease-${i + 1}`, `${c}px`));
    const cuts = [0, ...inner, H];
    const anchorIndex = who === "lead" ? 0 : 1;
    const panels: Panel[] = [];
    for (let i = 0; i < cuts.length - 1; i++) {
      const top = cuts[i];
      const h = cuts[i + 1] - top;
      const side = (i < anchorIndex ? -1 : i > anchorIndex ? 1 : 0) as Panel["side"];
      const el = document.createElement("div");
      el.className = "panel";
      el.style.top = `${top}px`;
      el.style.height = `${h}px`;
      el.style.transformOrigin = side === -1 ? "50% 100%" : "50% 0%";
      const clone = flat.cloneNode(true) as HTMLElement;
      clone.classList.add("panel__content");
      clone.style.top = `${-top}px`;
      clone.style.height = `${H}px`;
      clone.querySelectorAll("[id]").forEach((n) => n.removeAttribute("id"));
      el.innerHTML = `<div class="panel__front"><div class="panel__shade"></div></div><div class="panel__back"><div class="panel__shade"></div></div>`;
      const front = el.firstElementChild as HTMLElement;
      front.prepend(clone);
      // a crease highlight along the hinge edge
      if (side !== 0) el.dataset.hinge = side === -1 ? "bottom" : "top";
      fold3d.append(el);
      panels.push({
        el,
        fShade: front.querySelector(".panel__shade")!,
        bShade: el.querySelector(".panel__back .panel__shade")!,
        side,
        top,
        h,
        angle: 0,
      });
    }
    fold3d.inert = true;
    fold3d.hidden = false;
    flat.style.visibility = "hidden";
    li.classList.add("is-moving");
    const rig: Rig = { li, body, sheet, flat, fold3d, shadow, panels, anchor: panels[anchorIndex], H, lift: 0 };
    for (const p of panels) setAngle(rig, p, folded && p.side ? p.side * 180 : 0);
    layout(rig);
    return rig;
  }

  function setAngle(rig: Rig, p: Panel, a: number) {
    p.angle = a;
    const t = Math.abs(a) / 180; // 0 flat … 1 folded
    // the outer flap sits a hair above the inner one when both are folded
    gsap.set(p.el, { rotationX: a, z: p.side === -1 ? 1.4 * t : 0.7 * t, force3D: true });
    const s = Math.sin(rad(Math.abs(a)));
    const frontShown = Math.abs(a) < 90;
    // light comes from above: faces turned downward darken more than faces turned up
    const facingDown = (p.side === -1) === frontShown;
    const k = facingDown ? 0.3 : 0.08;
    p.fShade.style.opacity = frontShown ? String(k * s) : "0";
    p.bShade.style.opacity = frontShown ? "0" : String(0.03 + k * s);
    // a flap hanging over the anchor casts a soft shadow on it
    let cast = 0;
    for (const q of rig.panels) if (q.side) cast = Math.max(cast, Math.abs(q.angle) > 90 ? 0.12 * Math.sin(rad(Math.abs(q.angle))) : 0);
    rig.anchor.fShade.style.opacity = String(cast);
  }

  /** Visible extent of the paper: unfolding flaps push the layout open, with weight. */
  function layout(rig: Rig) {
    let above = 0;
    let below = 0;
    for (const p of rig.panels) {
      const e = p.h * Math.max(0, Math.cos(rad(p.angle)));
      if (p.side === -1) above += e;
      if (p.side === 1) below += e;
    }
    const top = rig.anchor.top - above;
    const height = above + rig.anchor.h + below;
    gsap.set(rig.sheet, { y: -top + rig.lift });
    rig.body.style.height = `${Math.max(height, 0)}px`;
    rig.shadow.style.top = `${top}px`;
    rig.shadow.style.height = `${height}px`;
    rig.shadow.style.opacity = String(0.35 + 0.65 * ((height - rig.anchor.h) / Math.max(1, rig.H - rig.anchor.h)));
  }

  function finish(rig: Rig) {
    rig.fold3d.replaceChildren();
    rig.fold3d.hidden = true;
    rig.flat.style.visibility = "";
    gsap.set(rig.sheet, { clearProps: "transform,opacity,zIndex" });
    rig.body.style.height = "";
    rig.li.classList.remove("is-moving");
    rig.li.classList.add("is-open");
  }

  function unfold(rig: Rig) {
    const tl = gsap.timeline();
    const order = [...rig.panels.filter((p) => p.side === -1), ...rig.panels.filter((p) => p.side === 1)];
    order.forEach((p, i) => {
      const st = { a: p.angle };
      tl.to(
        st,
        {
          a: 0,
          duration: 0.95,
          ease: "unfold",
          onUpdate: () => {
            setAngle(rig, p, st.a);
            layout(rig);
          },
        },
        i === 0 ? 0 : ">-0.32",
      );
    });
    return tl;
  }

  /* ---------------- arrivals ---------------- */

  function arrive(li: HTMLElement): Promise<void> {
    const who = LETTERS[li.dataset.id!].who;
    li.style.visibility = "";
    li.classList.remove("is-open");
    if (reduce) {
      li.querySelector<HTMLElement>(".letter__body")!.style.height = "";
      li.classList.add("is-open");
      return Promise.resolve();
    }
    const rig = buildRig(li, true);
    const tl = timeline();

    if (who === "agent") {
      const env = document.createElement("div");
      env.className = "env";
      env.setAttribute("aria-hidden", "true");
      env.innerHTML = `<div class="env__back"></div><div class="env__front"><span class="env__to"><span data-bind="from"></span>${V().area ? ', <span data-bind="area"></span>' : ""}</span></div><div class="env__flap"></div>`;
      const envH = rig.anchor.h + 22;
      env.style.height = `${envH}px`;
      rig.body.prepend(env);
      bind(env);
      const parts = Array.from(env.children) as HTMLElement[];
      const flap = env.querySelector<HTMLElement>(".env__flap")!;
      const st = { lift: 12, drop: -44, a: 0 };
      const applyEnv = () => {
        rig.lift = st.lift + st.drop;
        layout(rig);
        rig.body.style.height = `${Math.max(parseFloat(rig.body.style.height), envH + Math.min(0, st.drop))}px`;
      };
      gsap.set(parts, { y: -44, opacity: 0 });
      gsap.set(rig.sheet, { opacity: 0, zIndex: 2 });
      applyEnv();
      tl.to(parts, { y: 0, opacity: 1, duration: 0.75, ease: "paper" }, 0)
        .to(rig.sheet, { opacity: 1, duration: 0.3, ease: "settle" }, 0.1)
        .to(st, { drop: 0, duration: 0.75, ease: "paper", onUpdate: applyEnv }, 0)
        .to(
          st,
          {
            a: -180,
            duration: 0.55,
            ease: "heavy",
            onUpdate: () => {
              gsap.set(flap, { rotationX: st.a, transformPerspective: 700 });
              flap.style.zIndex = st.a < -90 ? "1" : "4";
              flap.classList.toggle("is-inside", st.a < -90);
            },
          },
          0.8,
        )
        .to(st, { lift: -rig.anchor.h * 0.66, duration: 0.62, ease: "heavy", onUpdate: applyEnv }, 1.2)
        .add(() => gsap.set(rig.sheet, { zIndex: 5 }), 1.72)
        .to(parts, { y: 60, opacity: 0, duration: 0.55, ease: "heavy" }, 1.74)
        .to(st, { lift: 0, duration: 0.6, ease: "settle", onUpdate: applyEnv }, 1.74)
        .add(() => env.remove(), 2.3)
        .add(unfold(rig), 2.2);
    } else if (who === "lead") {
      gsap.set(rig.sheet, { x: 36, opacity: 0, rotation: 1.4 });
      tl.to(rig.sheet, { x: 0, opacity: 1, rotation: 0, duration: 0.7, ease: "settle" }, 0).add(unfold(rig), 0.5);
    } else {
      const st = { lift: -26 };
      gsap.set(rig.sheet, { opacity: 0 });
      tl.to(rig.sheet, { opacity: 1, duration: 0.3 }, 0)
        .to(st, { lift: 0, duration: 0.7, ease: "paper", onUpdate: () => ((rig.lift = st.lift), layout(rig)) }, 0)
        .add(unfold(rig), 0.55);
    }
    return new Promise((res) => tl.eventCallback("onComplete", () => (finish(rig), res())));
  }

  /** Re-fold an open letter and shrink it to its one-line strip. */
  function foldAway(li: HTMLElement, instant = false): Promise<void> {
    const line = li.querySelector<HTMLElement>(".letter__line")!;
    const body = li.querySelector<HTMLElement>(".letter__body")!;
    const done = () => {
      const hadFocus = body.contains(document.activeElement);
      body.hidden = true;
      body.style.height = "";
      line.hidden = false;
      line.setAttribute("aria-expanded", "false");
      li.classList.remove("is-open", "is-moving");
      li.classList.add("is-folded");
      if (hadFocus) line.focus({ preventScroll: true });
    };
    if (instant || reduce || body.hidden) {
      done();
      return Promise.resolve();
    }
    const rig = buildRig(li, false);
    const tl = timeline();
    const order = [...rig.panels.filter((p) => p.side === 1), ...rig.panels.filter((p) => p.side === -1)];
    order.forEach((p, i) => {
      const st = { a: 0 };
      tl.to(
        st,
        { a: p.side * 180, duration: 0.5, ease: "fold", onUpdate: () => (setAngle(rig, p, st.a), layout(rig)) },
        i === 0 ? 0 : ">-0.12",
      );
    });
    return new Promise((res) =>
      tl.eventCallback("onComplete", () => {
        const h = rig.anchor.h;
        rig.fold3d.replaceChildren();
        rig.fold3d.hidden = true;
        rig.flat.style.visibility = "";
        gsap.set(rig.sheet, { clearProps: "transform" });
        done();
        gsap.fromTo(line, { height: h }, { height: "auto", duration: 0.45, ease: "settle", clearProps: "height", onComplete: res });
      }),
    );
  }

  /** Reopen a strip: it swells back into the folded sheet, then opens. */
  async function reopen(li: HTMLElement) {
    if (li.classList.contains("is-moving")) return;
    const line = li.querySelector<HTMLElement>(".letter__line")!;
    const lineH = line.offsetHeight;
    line.hidden = true;
    line.setAttribute("aria-expanded", "true");
    li.classList.remove("is-folded");
    if (reduce) {
      li.querySelector<HTMLElement>(".letter__body")!.hidden = false;
      li.classList.add("is-open");
    } else {
      const rig = buildRig(li, true);
      const tl = timeline();
      const st = { h: lineH };
      const target = rig.anchor.h;
      tl.to(st, {
        h: target,
        duration: 0.3,
        ease: "settle",
        onUpdate: () => {
          rig.body.style.height = `${st.h}px`;
        },
      }).add(unfold(rig), 0.2);
      await new Promise<void>((res) => tl.eventCallback("onComplete", () => (finish(rig), res())));
    }
    li.querySelector<HTMLElement>(".sheet__foldbtn")?.focus({ preventScroll: true });
  }

  stack.addEventListener("click", (e) => {
    const t = e.target as HTMLElement;
    const li = t.closest<HTMLElement>(".letter");
    if (!li || li.classList.contains("is-moving")) return;
    if (t.closest(".letter__line")) reopen(li);
    else if (t.closest(".sheet__foldbtn")) foldAway(li).then(() => li.querySelector<HTMLElement>(".letter__line")!.focus({ preventScroll: true }));
  });

  /* ---------------- the conversation ---------------- */

  function keepInView(li: HTMLElement) {
    const r = li.getBoundingClientRect();
    const mobile = window.matchMedia("(max-width: 760px)").matches;
    if (r.top > innerHeight * (mobile ? 0.42 : 0.5) || r.top < 80) {
      scrollTo(window.scrollY + r.top - innerHeight * (mobile ? 0.16 : 0.2));
    }
  }

  async function add(id: string, scroll = true) {
    const def = LETTERS[id];
    const open = Array.from(stack.querySelectorAll<HTMLElement>(".letter.is-open"));
    const li = create(def);
    li.querySelector<HTMLElement>(".letter__body")!.style.height = "0px";
    li.style.visibility = "hidden"; // until its arrival starts
    stack.append(li);
    const folding = open.map((o) => foldAway(o));
    // scroll once the letters above have settled, so the target doesn't move under us
    if (scroll) Promise.all(folding).then(() => keepInView(li));
    if (!reduce) await wait(open.length ? 0.35 : 0);
    const who = def.who === "agent" ? V().agent : def.who === "lead" ? vals().from : "";
    status.textContent =
      def.who === "card" ? `${V().booked}: Thursday, 10:30 am (example).` : `New email from ${who}: ${stripTokens(subjectOf(def))}.`;
    await Promise.all([arrive(li), ...folding]);
  }

  const stripTokens = (s: string) => {
    const v = vals();
    return s.replace(/\{(name|greet|from|area|who|c)\}/g, (_, k: Bind) => v[k]);
  };

  const wait = (s: number) => new Promise<void>((r) => setTimeout(r, reduce ? 0 : s * 1000));

  async function step(fn: () => Promise<void>) {
    if (busy) return;
    busy = true;
    syncControls();
    const my = run;
    try {
      await fn();
    } finally {
      if (my === run) {
        busy = false;
        syncControls();
      }
    }
  }

  function syncControls() {
    const v = vals();
    const replyText = phase === "offered" ? "Accept Thursday, 10:30 am" : `Reply as ${v.name || "the lead"}`;
    if (replyLabel.textContent !== replyText) replyLabel.textContent = replyText;
    btnReply.hidden = phase === "booked";
    setDisabled(btnReply, busy || !started);
    setDisabled(btnNext, busy || !started || replied || fu >= FOLLOW_UPS.length);
    if (replied) {
      queue.innerHTML = "";
      queue.append("Follow-ups stopped: ", span("who"), " replied.");
    } else if (!started) {
      queue.textContent = "";
    } else if (fu < FOLLOW_UPS.length) {
      queue.textContent = `Next follow-up: in ${NEXT_GAP[fu]}, if there’s no reply.`;
    } else {
      queue.textContent = "That’s the last follow-up in this example sequence.";
    }
    queue.querySelectorAll<HTMLElement>("[data-bind]").forEach((el) => (el.textContent = v[el.dataset.bind as Bind]));
  }

  const span = (k: Bind) => {
    const s = document.createElement("span");
    s.dataset.bind = k;
    return s;
  };

  function setDisabled(b: HTMLButtonElement, off: boolean) {
    b.setAttribute("aria-disabled", String(off));
  }

  btnNext.addEventListener("click", () => {
    if (btnNext.getAttribute("aria-disabled") === "true") return;
    step(() => add(FOLLOW_UPS[fu++]));
  });

  btnReply.addEventListener("click", () => {
    if (btnReply.getAttribute("aria-disabled") === "true") return;
    const my = run;
    if (phase === "start") {
      step(async () => {
        replied = true;
        await add("answer");
        await wait(0.5);
        if (my !== run) return;
        await add("offer");
        phase = "offered";
      });
    } else if (phase === "offered") {
      step(async () => {
        await add("accept");
        await wait(0.45);
        if (my !== run) return;
        phase = "booked";
        await add("booked");
        btnReset.focus({ preventScroll: true });
      });
    }
  });

  /** Clears the desk and starts the conversation again, with whichever business is chosen. */
  function restart(delay: number) {
    run++;
    live.forEach((tl) => tl.kill());
    live.clear();
    stack.replaceChildren();
    phase = "start";
    replied = false;
    fu = 0;
    busy = false;
    started = false;
    begin(delay);
  }
  btnReset.addEventListener("click", () => restart(0.5));

  /* ---------------- inputs ---------------- */

  const rebind = () => {
    bind();
    stack.querySelectorAll<HTMLElement>(".letter.is-open:not(.is-moving)").forEach(placeCreases);
  };
  nameIn.addEventListener("input", rebind);
  areaIn.addEventListener("input", rebind);
  root.querySelectorAll<HTMLInputElement>('input[name="intent"]').forEach((r) =>
    r.addEventListener("change", () => {
      if (!r.checked) return;
      intent = r.value as Intent;
      areaField.hidden = !V().area;
      // a different business means a different conversation: start it again rather than
      // leave letters from the old one on the desk
      if (started || busy || stack.children.length > 1) {
        restart(0.35);
        return;
      }
      stack.querySelectorAll<HTMLElement>(".letter").forEach((li) => render(li));
      bind();
    }),
  );

  /* ---------------- first view ---------------- */

  /** The lead's message is on the desk from the start, so this side is never empty. */
  function seed() {
    const li = create(LETTERS.message);
    stack.append(li);
    li.classList.add("is-open");
  }

  async function begin(delay = 0) {
    const my = run;
    await step(async () => {
      if (!stack.children.length) seed();
      await wait(delay);
      if (my !== run) return;
      await add("reply", false);
      started = true;
    });
  }

  seed();
  syncControls();
  // the reply arrives as soon as the desk starts to come into view
  const io = new IntersectionObserver(
    (entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        io.disconnect();
        begin(0.25);
      }
    },
    { threshold: 0, rootMargin: "0px 0px -8% 0px" },
  );
  io.observe(root.querySelector(".demo__desk")!);
}
