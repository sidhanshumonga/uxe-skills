function mount(root) {
  const el = root.matches('.ux-fab-dial') ? root : root.querySelector('.ux-fab-dial');
  const main = el.querySelector('.ux-fab-dial-main');
  const toggle = () => { const o = el.classList.toggle('is-open'); main.setAttribute('aria-expanded', o); };
  main.addEventListener('click', toggle);
  const t = setInterval(toggle, 1500);
  main.addEventListener('pointerdown', () => clearInterval(t), { once: true });
  return () => { clearInterval(t); main.removeEventListener('click', toggle); };
}
