import gsap from "gsap";

/**
 * Founder and questions. No photo: large serif initials with the lamplight dot from the b,
 * the note in the founder's words, and a signature line.
 * The FAQ uses <details>, so it works with no script at all; with script, answers open and
 * close with a height tween instead of a jump.
 */

const MONOGRAM = `<span class="founder__initials">UM</span>`;

export function initFounder({ reduce }: { reduce: boolean }) {
  const root = document.querySelector<HTMLElement>("#founder");
  if (!root) return;
  root.querySelector<HTMLElement>(".founder__mark")!.innerHTML = MONOGRAM;

  root.querySelectorAll<HTMLDetailsElement>(".faq__item").forEach((d) => {
    const summary = d.querySelector("summary")!;
    const body = d.querySelector<HTMLElement>(".faq__a")!;
    summary.addEventListener("click", (e) => {
      if (reduce) return; // let the browser open and close it instantly
      e.preventDefault();
      if (d.open) {
        d.classList.add("is-closing");
        gsap.to(body, {
          height: 0,
          duration: 0.35,
          ease: "fold",
          onComplete: () => {
            d.open = false;
            d.classList.remove("is-closing");
            gsap.set(body, { clearProps: "height" });
          },
        });
      } else {
        d.open = true;
        gsap.fromTo(body, { height: 0 }, { height: body.scrollHeight, duration: 0.45, ease: "unfold", onComplete: () => gsap.set(body, { clearProps: "height" }) });
      }
    });
  });
}
