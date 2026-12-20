// Pupils track the pointer anywhere on the page (max 14px off-centre). Without a pointer they glance around.
function mount(root) {
  const el = root.matches('.ux-eyes-follow') ? root : root.querySelector('.ux-eyes-follow');
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};
  const pupils = [...el.querySelectorAll('i')];
  let raf = 0, px = 0, py = 0;
  const draw = () => {
    raf = 0;
    pupils.forEach((p) => {
      const r = p.parentElement.getBoundingClientRect(), dx = px - (r.left + r.width / 2), dy = py - (r.top + r.height / 2);
      const d = Math.hypot(dx, dy) || 1, m = Math.min(14, d / 8);
      p.style.setProperty('--x', (dx / d) * m + 'px'); p.style.setProperty('--y', (dy / d) * m + 'px');
    });
  };
  const move = (e) => { px = e.clientX; py = e.clientY; el.classList.add('is-tracking'); if (!raf) raf = requestAnimationFrame(draw); };
  addEventListener('pointermove', move, { passive: true });
  return () => { cancelAnimationFrame(raf); removeEventListener('pointermove', move); };
}
