// Adds a ripple at the pointer position; keyboard presses ripple from the centre.
function mount(root) {
  const btn = root.matches('.ux-button-ripple') ? root : root.querySelector('.ux-button-ripple');
  const onDown = (e) => {
    const r = btn.getBoundingClientRect();
    const x = e.clientX ? e.clientX - r.left : r.width / 2, y = e.clientY ? e.clientY - r.top : r.height / 2;
    const w = document.createElement('span');
    w.className = 'ux-button-ripple-wave';
    w.style.left = x + 'px'; w.style.top = y + 'px';
    w.style.setProperty('--s', String(Math.hypot(Math.max(x, r.width - x), Math.max(y, r.height - y)) / 10 + 1));
    btn.appendChild(w);
    w.addEventListener('animationend', () => w.remove());
  };
  btn.addEventListener('pointerdown', onDown);
  return () => btn.removeEventListener('pointerdown', onDown);
}
