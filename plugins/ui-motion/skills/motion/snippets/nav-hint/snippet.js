// Show once per device. localStorage can throw (private mode, sandboxed iframes), so guard it.
function mount(root, { key = 'ux-nav-hint-seen' } = {}) {
  const bubble = root.querySelector('.ux-nav-hint-bubble');
  let seen = false;
  try { seen = localStorage.getItem(key) === '1'; } catch {}
  if (seen) { bubble.remove(); return () => {}; }
  const done = () => { try { localStorage.setItem(key, '1'); } catch {} bubble.remove(); };
  bubble.addEventListener('animationend', done);
  return () => bubble.removeEventListener('animationend', done);
}
