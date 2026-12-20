// Max tilt 12°. The glare moves opposite to the tilt, the way a reflection does. Idles with a slow sway until touched.
function mount(root) {
  const el = root.matches('.ux-hover-tilt') ? root : root.querySelector('.ux-hover-tilt');
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};
  const card = el.querySelector('.ux-hover-tilt-card'), glare = el.querySelector('.ux-hover-tilt-glare');
  el.classList.add('is-idle');
  let raf = 0, px = 0, py = 0;
  const draw = () => { raf = 0; card.style.setProperty('--rx', (-py * 12).toFixed(2) + 'deg'); card.style.setProperty('--ry', (px * 12).toFixed(2) + 'deg'); glare.style.setProperty('--gx', (-30 + px * -40) + '%'); glare.style.setProperty('--gy', (-30 + py * -40) + '%'); };
  const move = (e) => { const r = card.getBoundingClientRect(); px = (e.clientX - r.left) / r.width - .5; py = (e.clientY - r.top) / r.height - .5; el.classList.remove('is-idle'); el.classList.add('is-tracking'); if (!raf) raf = requestAnimationFrame(draw); };
  const leave = () => { el.classList.remove('is-tracking'); px = py = 0; draw(); };
  el.addEventListener('pointermove', move); el.addEventListener('pointerleave', leave);
  return () => { cancelAnimationFrame(raf); el.removeEventListener('pointermove', move); el.removeEventListener('pointerleave', leave); };
}
