// Open on the button, close on scrim tap or Escape. Focus moves into the sheet and back.
function mount(root) {
  const el = root.querySelector('.ux-bottom-sheet');
  const opener = el.querySelector('.ux-bottom-sheet-open');
  const panel = el.querySelector('.ux-bottom-sheet-panel');
  panel.tabIndex = -1;
  const open = () => { el.classList.add('is-open'); panel.focus({ preventScroll: true }); };
  const close = () => { el.classList.remove('is-open'); opener.focus({ preventScroll: true }); };
  const onKey = (e) => { if (e.key === 'Escape' && el.classList.contains('is-open')) close(); };
  opener.addEventListener('click', open);
  el.querySelector('.ux-bottom-sheet-scrim').addEventListener('click', close);
  document.addEventListener('keydown', onKey);
  return () => document.removeEventListener('keydown', onKey);
}
