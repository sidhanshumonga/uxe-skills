function mount(root) {
  const el = root.matches('.ux-side-drawer') ? root : root.querySelector('.ux-side-drawer');
  const open = el.querySelector('.ux-side-drawer-page button'), close = el.querySelector('.ux-side-drawer-close');
  const set = (v) => () => el.classList.toggle('is-open', v);
  const o = set(true), c = set(false);
  open.addEventListener('click', o); close.addEventListener('click', c);
  return () => { open.removeEventListener('click', o); close.removeEventListener('click', c); };
}
