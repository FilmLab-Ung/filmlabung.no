// Inngang ("Visning" in the form): a part further down the page waits, hidden, until it is scrolled to, then appears. Nothing
// waits without scripts or for visitors who ask for less motion. Each part appears once. Shared by every part (Section.astro)
// and by Spraytekst (Spray.astro), which lies between the parts; the page loads it once.
// A custom element, the box inside the part that appears (README, "The parts' scripts"): <part-inngang> starts whenever its part
// appears on the page, and ends what it started when the part is removed.
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const seen = new IntersectionObserver(entries => {
  for (const e of entries) if (e.isIntersecting) { e.target.classList.replace('pre', 'go'); seen.unobserve(e.target); }
}, { rootMargin: '0px 0px -12% 0px' });

class Inngang extends HTMLElement {
  #part?: HTMLElement;
  connectedCallback() {
    const part = this.#part = this.parentElement!;
    part.classList.remove('pre', 'go');   // put back on the page, it starts from the beginning
    // A part not drawn at all has no size: folded away on the catalogue page (Fold.astro), it waits as a part below the screen does
    const box = part.getBoundingClientRect();
    if (still || !part.matches('[data-in]:not([data-in="none"])') || box.height > 0 && box.top <= innerHeight) return;
    part.classList.add('pre'); seen.observe(part);
  }
  disconnectedCallback() { seen.unobserve(this.#part!); }
}
customElements.define('part-inngang', Inngang);
