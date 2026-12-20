// First hover waits 400ms; once a tip is showing, moving to the next button glides it over with no delay.
function mount(root) {
  const el = root.matches('.ux-tooltip') ? root : root.querySelector('.ux-tooltip');
  const tip = el.querySelector('.ux-tooltip-tip');
  let warm = false, t, cool;
  const place = (b) => { tip.textContent = b.getAttribute('aria-label'); tip.style.setProperty('--x', b.offsetLeft + b.offsetWidth / 2 - tip.offsetWidth / 2 + 'px'); };
  const show = (b) => {
    clearTimeout(t); clearTimeout(cool);
    if (warm) { place(b); el.classList.add('is-tipping'); return; }
    t = setTimeout(() => { el.classList.add('is-cold'); place(b); requestAnimationFrame(() => { el.classList.remove('is-cold'); el.classList.add('is-tipping'); warm = true; }); }, 400);
  };
  const hide = () => { clearTimeout(t); el.classList.remove('is-tipping'); cool = setTimeout(() => (warm = false), 300); };
  const over = (e) => { const b = e.target.closest('button'); b ? show(b) : 0; };
  el.addEventListener('pointerover', over); el.addEventListener('pointerleave', hide);
  el.addEventListener('focusin', over); el.addEventListener('focusout', hide);
  const demo = setTimeout(() => show(el.querySelector('button')), 300);
  return () => { clearTimeout(t); clearTimeout(cool); clearTimeout(demo); el.removeEventListener('pointerover', over); el.removeEventListener('pointerleave', hide); el.removeEventListener('focusin', over); el.removeEventListener('focusout', hide); };
}
