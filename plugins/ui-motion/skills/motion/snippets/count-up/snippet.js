// Animates every [data-ux-count-to] inside root. The final number is in the HTML already,
// so screen readers, no-JS and reduced-motion users get the real value.
function mount(root, { duration = 1000, locale } = {}) {
  const els = root.querySelectorAll('[data-ux-count-to]');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fmt = new Intl.NumberFormat(locale);
  const rafs = [];
  els.forEach((el) => {
    const to = Number(el.dataset.uxCountTo);
    if (reduce || !Number.isFinite(to)) return;
    el.setAttribute('aria-label', fmt.format(to));
    const start = performance.now();
    const tick = (now) => {
      const p = Math.min((now - start) / duration, 1);
      el.textContent = fmt.format(Math.round(to * (1 - Math.pow(1 - p, 3))));
      if (p < 1) rafs.push(requestAnimationFrame(tick));
    };
    rafs.push(requestAnimationFrame(tick));
  });
  return () => rafs.forEach(cancelAnimationFrame);
}
