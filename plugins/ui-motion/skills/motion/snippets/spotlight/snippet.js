// The light sits behind the cards; the 1px gaps between them act as borders that light up near the pointer.
function mount(root) {
  const el = root.matches('.ux-spotlight') ? root : root.querySelector('.ux-spotlight');
  const light = el.querySelector('.ux-spotlight-light');
  el.classList.add('is-idle');
  let raf = 0, x = 0, y = 0;
  const move = (e) => { const r = el.getBoundingClientRect(); x = e.clientX - r.left; y = e.clientY - r.top; el.classList.remove('is-idle'); if (!raf) raf = requestAnimationFrame(() => { raf = 0; light.style.setProperty('--x', x + 'px'); light.style.setProperty('--y', y + 'px'); light.style.setProperty('--o', 1); }); };
  const leave = () => light.style.setProperty('--o', .25);
  el.addEventListener('pointermove', move); el.addEventListener('pointerleave', leave);
  return () => { cancelAnimationFrame(raf); el.removeEventListener('pointermove', move); el.removeEventListener('pointerleave', leave); };
}
