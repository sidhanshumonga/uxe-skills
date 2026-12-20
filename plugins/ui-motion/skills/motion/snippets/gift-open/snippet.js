// Opens on click (and once on mount for the demo). Click again to re-wrap.
function mount(root) {
  const btn = root.matches('.ux-gift-open') ? root : root.querySelector('.ux-gift-open');
  const toggle = () => { const o = !btn.classList.contains('is-open'); btn.classList.remove('is-open'); void btn.offsetWidth; btn.classList.toggle('is-open', o); btn.setAttribute('aria-label', o ? 'Gift opened: 50% off' : 'Open your gift'); };
  btn.addEventListener('click', toggle);
  const t = setTimeout(toggle, 400);
  return () => { clearTimeout(t); btn.removeEventListener('click', toggle); };
}
