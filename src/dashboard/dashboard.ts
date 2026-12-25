import gsap from "gsap";
import { Flip } from "gsap/Flip";
import { LEADS, STATUS_LABEL, type Lead, type Status } from "./data";

gsap.registerPlugin(Flip);

type Filter = "all" | Status;
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");

/**
 * "Every lead, in one place." A product frame over example leads. Filters re-sort the list with
 * FLIP, so you see rows leave and the rest close up rather than a jump. Choosing a lead shows its
 * story: in a side panel on a wide screen, opened under the row on a phone.
 */
export function initDashboard({ reduce }: { reduce: boolean }) {
  const root = document.querySelector<HTMLElement>("#dashboard");
  if (!root) return;
  const list = root.querySelector<HTMLUListElement>(".dash__rows")!;
  const detail = root.querySelector<HTMLElement>(".dash__detail")!;
  const side = root.querySelector<HTMLElement>(".dash__side")!;
  const filters = Array.from(root.querySelectorAll<HTMLButtonElement>("[data-filter]"));
  const shown = root.querySelector<HTMLElement>("[data-shown]")!;
  const phone = window.matchMedia("(max-width: 760px)");

  let filter: Filter = "all";
  let selected: string | null = phone.matches ? null : LEADS[0].id;

  const count = (f: Filter) => (f === "all" ? LEADS.length : LEADS.filter((l) => l.status === f).length);
  filters.forEach((b) => {
    const n = b.querySelector(".dash__n");
    if (n) n.textContent = String(count(b.dataset.filter as Filter));
  });

  list.innerHTML = LEADS.map(
    (l) => `
    <li class="dash__row" data-id="${l.id}" data-status="${l.status}">
      <button type="button" class="dash__pick" aria-expanded="false" aria-controls="dash-detail">
        <span class="c-name"><span class="nm">${esc(l.name)}</span><span class="kind">${l.kind}</span></span>
        <span class="c-about">${esc(l.about)}</span>
        <span class="c-status"><span class="pill pill--${l.status}">${STATUS_LABEL[l.status]}</span></span>
        <span class="c-last">${esc(l.last)}</span>
        <span class="c-next">${esc(l.next)}</span>
      </button>
    </li>`,
  ).join("");
  const rows = Array.from(list.querySelectorAll<HTMLLIElement>(".dash__row"));

  function renderDetail(l: Lead) {
    detail.innerHTML = `
      <div class="dd__head">
        <p class="dd__name">${esc(l.name)}</p>
        <span class="pill pill--${l.status}">${STATUS_LABEL[l.status]}</span>
      </div>
      <p class="dd__about">${l.kind} · ${esc(l.about)}</p>
      <ol class="dd__line">
        ${l.timeline.map((e) => `<li><span class="dd__what">${esc(e.what)}</span><span class="dd__when">${esc(e.when)}</span></li>`).join("")}
        <li class="is-next"><span class="dd__what">${esc(l.next)}</span><span class="dd__when">Next</span></li>
      </ol>`;
  }

  function placeDetail() {
    const row = rows.find((r) => r.dataset.id === selected);
    rows.forEach((r) => {
      const on = r === row;
      r.classList.toggle("is-selected", on);
      r.querySelector("button")!.setAttribute("aria-expanded", String(on));
    });
    if (!row) {
      detail.hidden = true;
      if (!phone.matches) side.append(detail);
      return;
    }
    renderDetail(LEADS.find((l) => l.id === selected)!);
    detail.hidden = false;
    if (phone.matches) row.append(detail);
    else side.append(detail);
  }

  function applyFilter(f: Filter, animate: boolean) {
    const state = animate && !reduce ? Flip.getState(rows) : null;
    filter = f;
    filters.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.filter === f)));
    rows.forEach((r) => (r.hidden = f !== "all" && r.dataset.status !== f));
    // keep the panel on a lead that is still in the list
    const sel = rows.find((r) => r.dataset.id === selected);
    if (sel?.hidden) selected = phone.matches ? null : rows.find((r) => !r.hidden)?.dataset.id ?? null;
    placeDetail();
    const n = rows.filter((r) => !r.hidden).length;
    shown.textContent = `${n} ${n === 1 ? "lead" : "leads"}`;
    if (state) {
      Flip.from(state, {
        duration: 0.55,
        ease: "settle",
        absolute: true,
        stagger: 0.015,
        onEnter: (els) => gsap.fromTo(els, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.45, ease: "settle", delay: 0.12 }),
        onLeave: (els) => gsap.to(els, { opacity: 0, duration: 0.2, ease: "power1.in" }),
      });
    }
  }

  // changing a filter never moves the page: whatever happens to the list, the filters stay put on screen
  const bar = root.querySelector<HTMLElement>(".dash__tools")!;
  filters.forEach((b) =>
    b.addEventListener("click", () => {
      if (b.dataset.filter === filter) return;
      const before = bar.getBoundingClientRect().top;
      applyFilter(b.dataset.filter as Filter, true);
      const delta = bar.getBoundingClientRect().top - before;
      if (Math.abs(delta) > 0.5) {
        const lenis = (window as any).__brisq?.lenis;
        if (lenis) lenis.scrollTo(window.scrollY + delta, { immediate: true, force: true });
        else window.scrollTo(0, window.scrollY + delta);
      }
    }),
  );
  rows.forEach((r) =>
    r.querySelector("button")!.addEventListener("click", () => {
      selected = phone.matches && selected === r.dataset.id ? null : r.dataset.id!;
      placeDetail();
      if (!phone.matches && !reduce) gsap.fromTo(detail, { opacity: 0.4, x: 8 }, { opacity: 1, x: 0, duration: 0.4, ease: "settle" });
    }),
  );
  phone.addEventListener("change", () => {
    if (phone.matches) selected = null;
    else selected ??= rows.find((r) => !r.hidden)?.dataset.id ?? null;
    placeDetail();
  });

  applyFilter("all", false);

  // on a wide screen the frame keeps the height of the full list, so filtering never moves the page
  const lock = () => {
    list.style.minHeight = "";
    if (!phone.matches) list.style.minHeight = `${rows.reduce((h, r) => h + r.offsetHeight, 0) || list.offsetHeight}px`;
  };
  const measureAll = () => {
    const hidden = rows.filter((r) => r.hidden);
    hidden.forEach((r) => (r.hidden = false));
    lock();
    hidden.forEach((r) => (r.hidden = true));
  };
  measureAll();
  window.addEventListener("resize", measureAll);
  document.fonts?.ready.then(measureAll);
}
