function mount(root) {
  const el = root.matches('.ux-foil-shimmer') ? root : root.querySelector('.ux-foil-shimmer');
  const events = new AbortController();
  const { signal } = events;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let side = -1;
  function light(x, y) {
    el.style.setProperty('--x', x * 15 + '%');
    el.style.setProperty('--y', y * 12 + '%');
    el.style.setProperty('--tilt', x * 8 + 'deg');
  }
  el.addEventListener('pointermove', e => {
    if (reduce.matches) return;
    const r = el.getBoundingClientRect();
    light(2 * (e.clientX - r.left) / r.width - 1, 2 * (e.clientY - r.top) / r.height - 1);
  }, { signal });
  el.addEventListener('pointerleave', () => light(side * .6, 0), { signal });
  el.addEventListener('click', () => light(side *= -1, 0), { signal });
  return () => events.abort();
}
