function mount(root) {
  const el = root.matches('.ux-search-expand') ? root : root.querySelector('.ux-search-expand');
  const btn = el.querySelector('button'), input = el.querySelector('input');
  const set = (o) => { el.classList.toggle('is-open', o); btn.setAttribute('aria-expanded', o); input.tabIndex = o ? 0 : -1; if (o) input.focus({ preventScroll: true }); };
  const click = () => set(!el.classList.contains('is-open'));
  const key = (e) => { if (e.key === 'Escape') { set(false); btn.focus(); } };
  btn.addEventListener('click', click); input.addEventListener('keydown', key);
  const t = setInterval(click, 1600);
  el.addEventListener('pointerdown', () => clearInterval(t), { once: true });
  return () => { clearInterval(t); btn.removeEventListener('click', click); input.removeEventListener('keydown', key); };
}
