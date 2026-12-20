// Sets transform-origin to the press point so the squash collapses toward your finger.
function mount(root) {
  const btn = root.matches('.ux-jelly-wobble') ? root : root.querySelector('.ux-jelly-wobble');
  const onDown = (e) => {
    const r = btn.getBoundingClientRect();
    btn.style.setProperty('--ox', (e.clientX ? e.clientX - r.left : r.width / 2) + 'px');
    btn.style.setProperty('--oy', (e.clientY ? e.clientY - r.top : r.height / 2) + 'px');
    btn.classList.remove('is-jelly'); void btn.offsetWidth; btn.classList.add('is-jelly');
  };
  btn.addEventListener('pointerdown', onDown);
  const k = (e) => { if (e.key === ' ' || e.key === 'Enter') onDown({}); };
  btn.addEventListener('keydown', k);
  return () => { btn.removeEventListener('pointerdown', onDown); btn.removeEventListener('keydown', k); };
}
