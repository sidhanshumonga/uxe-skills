// Toggle on click; the highlight follows hover and arrow keys. Esc closes and returns focus.
function mount(root) {
  const el = root.matches('.ux-dropdown-menu') ? root : root.querySelector('.ux-dropdown-menu');
  const btn = el.querySelector('button'), hl = el.querySelector('.ux-dropdown-menu-hl'), items = [...el.querySelectorAll('li')];
  const at = (li) => { if (!li) return hl.classList.remove('is-on'); hl.style.setProperty('--y', li.offsetTop - 6 + 'px'); hl.classList.add('is-on'); };
  const toggle = (v = !el.classList.contains('is-open')) => { el.classList.toggle('is-open', v); btn.setAttribute('aria-expanded', v); if (!v) at(null); };
  const over = (e) => at(e.target.closest('li'));
  const key = (e) => {
    const i = items.indexOf(document.activeElement);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); toggle(true); const n = items[(i + (e.key === 'ArrowDown' ? 1 : items.length - 1)) % items.length]; n.focus(); at(n); }
    if (e.key === 'Escape') { toggle(false); btn.focus(); }
  };
  const click = () => toggle();
  btn.addEventListener('click', click); el.addEventListener('pointerover', over); el.addEventListener('keydown', key);
  const ul = el.querySelector('ul'), leave = () => at(null); ul.addEventListener('pointerleave', leave);
  return () => { btn.removeEventListener('click', click); el.removeEventListener('pointerover', over); el.removeEventListener('keydown', key); ul.removeEventListener('pointerleave', leave); };
}
