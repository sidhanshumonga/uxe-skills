// Measures the trigger and offsets the dialog's start so it scales out of the button. Uses native <dialog> for focus and Esc.
function mount(root) {
  const el = root.matches('.ux-modal-pop') ? root : root.querySelector('.ux-modal-pop');
  const dlg = el.querySelector('dialog'), openBtn = el.querySelector('.ux-modal-pop-open');
  const aim = () => {
    const b = openBtn.getBoundingClientRect(), d = dlg.getBoundingClientRect();
    dlg.style.setProperty('--dx', (b.left + b.width / 2) - (d.left + d.width / 2) + 'px');
    dlg.style.setProperty('--dy', (b.top + b.height / 2) - (d.top + d.height / 2) + 'px');
  };
  const open = () => { dlg.showModal(); aim(); dlg.getAnimations().forEach((a) => { a.cancel(); a.play(); }); };
  const close = (e) => { e && e.preventDefault(); if (!dlg.open || dlg.classList.contains('is-closing')) return; dlg.classList.add('is-closing'); dlg.addEventListener('animationend', () => { dlg.classList.remove('is-closing'); dlg.close(); openBtn.focus(); }, { once: true }); };
  openBtn.addEventListener('click', open);
  el.querySelector('.ux-modal-pop-close').addEventListener('click', () => close());
  dlg.addEventListener('cancel', close);
  const t = setTimeout(open, 400);
  return () => { clearTimeout(t); openBtn.removeEventListener('click', open); dlg.removeEventListener('cancel', close); if (dlg.open) dlg.close(); };
}
