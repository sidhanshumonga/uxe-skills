// Flips the theme, then grows a circle of the new background out of the switch, behind the text.
// The circle is transform-only; under reduced motion it is hidden and the colours crossfade instead.
function mount(root) {
  const el = root.matches('.ux-theme-toggle') ? root : root.querySelector('.ux-theme-toggle');
  const btn = el.querySelector('.ux-theme-toggle-btn');
  const wash = el.querySelector('.ux-theme-toggle-wash');
  const done = () => { el.classList.remove('is-washing'); el.style.removeProperty('background'); };
  const flip = () => {
    const dark = btn.getAttribute('aria-pressed') !== 'true';
    const animate = getComputedStyle(wash).display !== 'none';
    if (animate) {
      done();
      const box = el.getBoundingClientRect(), b = btn.getBoundingClientRect();
      const x = b.left + b.width / 2 - box.left, y = b.top + b.height / 2 - box.top;
      const r = Math.hypot(Math.max(x, box.width - x), Math.max(y, box.height - y));
      el.style.background = getComputedStyle(el).backgroundColor; // hold the old colour under the circle
      el.style.setProperty('--ux-x', x + 'px'); el.style.setProperty('--ux-y', y + 'px'); el.style.setProperty('--ux-d', 2 * r + 'px');
    }
    btn.setAttribute('aria-pressed', String(dark));
    el.dataset.theme = dark ? 'dark' : 'light';
    if (animate) { el.style.setProperty('--ux-wash', getComputedStyle(el).getPropertyValue('--ux-bg')); void wash.offsetWidth; el.classList.add('is-washing'); }
  };
  wash.addEventListener('animationend', done);
  btn.addEventListener('click', flip);
  const t = setInterval(flip, 2200);
  const stop = () => clearInterval(t);
  el.addEventListener('pointerdown', stop, { once: true });
  el.addEventListener('keydown', stop, { once: true });
  return () => { stop(); btn.removeEventListener('click', flip); wash.removeEventListener('animationend', done); el.removeEventListener('pointerdown', stop); el.removeEventListener('keydown', stop); };
}
