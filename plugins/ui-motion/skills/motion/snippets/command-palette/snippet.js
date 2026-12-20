// Filters rows as you type; ↑/↓ move the selection; ⌘K / Ctrl+K toggles. The demo types 'de' once.
function mount(root) {
  const el = root.matches('.ux-command-palette') ? root : root.querySelector('.ux-command-palette');
  const input = el.querySelector('input'), sel = el.querySelector('.ux-command-palette-sel'), rows = [...el.querySelectorAll('li')];
  let i = 0;
  const vis = () => rows.filter((r) => !r.hidden);
  const mark = () => { const v = vis(); i = Math.max(0, Math.min(i, v.length - 1)); sel.style.opacity = v.length ? 1 : 0; if (v[i]) { sel.style.setProperty('--y', v[i].offsetTop - 6 + 'px'); rows.forEach((r) => r.setAttribute('aria-selected', r === v[i])); } };
  const filter = () => { const q = input.value.toLowerCase(); rows.forEach((r) => (r.hidden = !r.textContent.toLowerCase().includes(q))); i = 0; mark(); };
  const key = (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'k') { e.preventDefault(); el.classList.toggle('is-open'); input.focus(); }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); i += e.key === 'ArrowDown' ? 1 : -1; i = (i + vis().length) % vis().length; mark(); }
  };
  const over = (e) => { const r = e.target.closest('li'); if (r) { i = vis().indexOf(r); mark(); } };
  input.addEventListener('input', filter); addEventListener('keydown', key); el.addEventListener('pointermove', over);
  mark();
  const ts = [setTimeout(() => { input.value = 'd'; filter(); }, 700), setTimeout(() => { input.value = 'de'; filter(); }, 900), setTimeout(() => { input.value = ''; filter(); }, 2600)];
  return () => { ts.forEach(clearTimeout); input.removeEventListener('input', filter); removeEventListener('keydown', key); el.removeEventListener('pointermove', over); };
}
