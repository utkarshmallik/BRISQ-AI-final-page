import gsap from "gsap";

/**
 * Pricing. One native range input (touch, mouse and keyboard all work, and screen readers know
 * it) drives three bars. Each bar is one option's monthly cost at that many booked
 * appointments, on one shared scale, so the bars themselves are the comparison.
 *
 *   Flat             $2,000
 *   Shared           $1,000 + $100 × n
 *   Pay per booking  $200 × n
 *
 * At n = 10 all three are exactly $2,000. Shared is never the lowest on its own, and the copy
 * never calls it cheapest or best value.
 */

export const PLANS = {
  flat: { name: "Flat", cost: (_n: number) => 2000 },
  shared: { name: "Shared", cost: (n: number) => 1000 + 100 * n },
  per: { name: "Pay per booking", cost: (n: number) => 200 * n },
} as const;
type Key = keyof typeof PLANS;
const KEYS: Key[] = ["flat", "shared", "per"];
const MAX = 5000; // the highest total on the slider: pay per booking at 25

export const usd = (v: number) => "$" + Math.round(v).toLocaleString("en-US");

/** The sentence under the bars. Pure, so the totals can be checked. */
export function summary(n: number) {
  const costs = KEYS.map((k) => ({ k, c: PLANS[k].cost(n) }));
  const min = Math.min(...costs.map((x) => x.c));
  const low = costs.filter((x) => x.c === min);
  const appts = `${n} booked ${n === 1 ? "appointment" : "appointments"} a month`;
  if (low.length === 3) return `At ${appts}, all three cost ${usd(min)} a month.`;
  if (low.length === 2) return `At ${appts}, ${PLANS[low[0].k].name} and ${PLANS[low[1].k].name} both cost ${usd(min)}, the lowest.`;
  return `At ${appts}, ${PLANS[low[0].k].name} costs the least: ${usd(min)} a month.`;
}

export function initPricing({ reduce }: { reduce: boolean }) {
  const found = document.querySelector<HTMLElement>("#pricing");
  if (!found) return;
  const root: HTMLElement = found;
  const range = root.querySelector<HTMLInputElement>(".price__range")!;
  const count = root.querySelector<HTMLOutputElement>("[data-count]")!;
  const result = root.querySelector<HTMLElement>("[data-result]")!;
  const rows = KEYS.map((k) => {
    const li = root.querySelector<HTMLElement>(`[data-plan="${k}"]`)!;
    return { k, li, bar: li.querySelector<HTMLElement>(".plan__bar span")!, total: li.querySelector<HTMLElement>("[data-total]")!, shown: { v: PLANS[k].cost(+range.value) } };
  });

  let first = true;
  function update() {
    const n = +range.value;
    count.textContent = String(n);
    range.style.setProperty("--fill", `${(n / 25) * 100}%`);
    range.setAttribute("aria-valuetext", `${n} booked ${n === 1 ? "appointment" : "appointments"} a month`);
    const costs = rows.map((r) => PLANS[r.k].cost(n));
    const min = Math.min(...costs);
    rows.forEach((r, i) => {
      const c = costs[i];
      r.li.classList.toggle("is-low", c === min);
      const w = c / MAX;
      if (first || reduce) {
        gsap.set(r.bar, { scaleX: w });
        r.shown.v = c;
        r.total.textContent = usd(c);
      } else {
        gsap.to(r.bar, { scaleX: w, duration: 0.6, ease: "settle", overwrite: true });
        gsap.to(r.shown, { v: c, duration: 0.45, ease: "settle", overwrite: true, onUpdate: () => (r.total.textContent = usd(r.shown.v)), onComplete: () => (r.total.textContent = usd(c)) });
      }
    });
    root.classList.toggle("is-tie", costs.every((c) => c === costs[0]));
    result.textContent = summary(n);
    first = false;
  }
  range.addEventListener("input", update);
  update();
}
