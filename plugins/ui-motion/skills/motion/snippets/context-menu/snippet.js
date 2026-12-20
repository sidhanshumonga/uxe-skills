// Opens at the pointer; if it would overflow, it opens up and/or left and the scale origin flips to match.
function mount(root) {
  const el = root.matches('.ux-context-menu') ? root : root.querySelector('.ux-context-menu');
  const menu = el.querySelector('ul');
  const open = (x, y) => {
    menu.hidden = false;
    const w = menu.offsetWidth, h = menu.offsetHeight, left = x + w > el.clientWidth, up = y + h > el.clientHeight;
    menu.style.setProperty('--x', (left ? x - w : x) + 'px'); menu.style.setProperty('--y', (up ? y - h : y) + 'px');
    menu.style.setProperty('--ox', left ? '100%' : '0'); menu.style.setProperty('--oy', up ? '100%' : '0');
    menu.getAnimations().forEach((a) => { a.cancel(); a.play(); });
  };
  const ctx = (e) => { e.preventDefault(); const r = el.getBoundingClientRect(); open(e.clientX - r.left, e.clientY - r.top); };
  const close = (e) => { if (!menu.contains(e.target)) menu.hidden = true; };
  const key = (e) => { if (e.key === 'Escape') menu.hidden = true; if (e.key === 'ContextMenu' || (e.shiftKey && e.key === 'F10')) { e.preventDefault(); open(20, 20); } };
  el.addEventListener('contextmenu', ctx); el.addEventListener('pointerdown', close); el.addEventListener('keydown', key);
  const demo = setTimeout(() => open(190, 120), 400);
  return () => { clearTimeout(demo); el.removeEventListener('contextmenu', ctx); el.removeEventListener('pointerdown', close); el.removeEventListener('keydown', key); };
}
