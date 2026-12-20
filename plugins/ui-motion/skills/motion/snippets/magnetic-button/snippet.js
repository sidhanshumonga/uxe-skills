// Pulls the button up to 30% of the pointer offset. Skipped for touch and reduced motion.
function mount(root) {
  const area = root.matches('.ux-magnetic-button') ? root : root.querySelector('.ux-magnetic-button');
  const btn = area.querySelector('button');
  if (!matchMedia('(pointer: fine)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};
  const move = (e) => {
    const r = btn.getBoundingClientRect();
    area.classList.add('is-near');
    btn.style.setProperty('--x', (e.clientX - r.left - r.width / 2) * 0.3 + 'px');
    btn.style.setProperty('--y', (e.clientY - r.top - r.height / 2) * 0.3 + 'px');
  };
  const leave = () => { area.classList.remove('is-near'); btn.style.setProperty('--x', '0px'); btn.style.setProperty('--y', '0px'); };
  area.addEventListener('pointermove', move); area.addEventListener('pointerleave', leave);
  return () => { area.removeEventListener('pointermove', move); area.removeEventListener('pointerleave', leave); };
}
