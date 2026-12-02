// Inngang ("Visning" in the form): a part further down the page waits, hidden, until it is scrolled to, then appears. Nothing
// waits without scripts or for visitors who ask for less motion. Each part appears once. Shared by every part (Section.astro)
// and by Spraytekst (Spray.astro), which lies between the parts; the page loads it once.
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const seen = new IntersectionObserver(entries => {
    for (const e of entries) if (e.isIntersecting) { e.target.classList.replace('pre', 'go'); seen.unobserve(e.target); }
  }, { rootMargin: '0px 0px -12% 0px' });
  for (const part of document.querySelectorAll('.s[data-in]:not([data-in="none"])')) {
    if (part.getBoundingClientRect().top > innerHeight) { part.classList.add('pre'); seen.observe(part); }
  }
}
