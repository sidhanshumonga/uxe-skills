function mount(root) {
  const el = root.matches('.ux-ticket-parallax') ? root : root.querySelector('.ux-ticket-parallax');
  const events = new AbortController();
  const { signal } = events;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  function tilt(x, y) {
    el.style.setProperty('--rx', -y * 8 + 'deg');
    el.style.setProperty('--ry', x * 10 + 'deg');
    el.style.setProperty('--x', -x * 12 + 'px');
    el.style.setProperty('--y', -y * 8 + 'px');
  }
  el.addEventListener('pointermove', e => {
    if (reduce.matches) return;
    const r = el.getBoundingClientRect();
    tilt(2 * (e.clientX - r.left) / r.width - 1, 2 * (e.clientY - r.top) / r.height - 1);
  }, { signal });
  el.addEventListener('pointerleave', () => tilt(0, 0), { signal });
  el.addEventListener('click', () => tilt(el.classList.toggle('alt') ? 1 : -1, .5), { signal });
  return () => events.abort();
}
