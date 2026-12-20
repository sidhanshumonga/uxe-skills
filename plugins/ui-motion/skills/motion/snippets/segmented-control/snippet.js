// Sets --i on the group; the thumb and the white text layer both read it.
function mount(root) {
  const el = root.matches('.ux-segmented-control') ? root : root.querySelector('.ux-segmented-control');
  const btns = [...el.querySelectorAll('[role=radio]')];
  const set = (i) => { el.style.setProperty('--i', i); btns.forEach((b, j) => { b.setAttribute('aria-checked', i === j); b.tabIndex = i === j ? 0 : -1; }); };
  const click = (e) => { const b = e.target.closest('[role=radio]'); if (b) set(btns.indexOf(b)); };
  const key = (e) => { const i = btns.indexOf(document.activeElement); if (i < 0) return; const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d) { const n = (i + d + btns.length) % btns.length; set(n); btns[n].focus(); } };
  el.addEventListener('click', click); el.addEventListener('keydown', key); set(0);
  let i = 0; const demo = setInterval(() => set(++i % btns.length), 1400);
  el.addEventListener('pointerdown', () => clearInterval(demo), { once: true });
  return () => { clearInterval(demo); el.removeEventListener('click', click); el.removeEventListener('keydown', key); };
}
