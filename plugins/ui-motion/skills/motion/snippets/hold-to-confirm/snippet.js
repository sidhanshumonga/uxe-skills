// Press and hold to fill; the action commits on release once full (WCAG 2.5.2: nothing fires on
// the down-event, and letting go early cancels). Space or Enter held on the keyboard works the same.
function mount(root) {
  const btn = root.matches('.ux-hold-to-confirm') ? root : root.querySelector('.ux-hold-to-confirm');
  const label = btn.querySelector('.ux-hold-to-confirm-label');
  const idle = label.textContent;
  const dur = parseFloat(getComputedStyle(btn).getPropertyValue('--ux-dur')) || 1200;
  let timer = 0, reset = 0, holding = false;
  const set = (cls, text) => { btn.classList.remove('is-holding', 'is-armed', 'is-done'); if (cls) btn.classList.add(cls); label.textContent = text; };
  const start = () => {
    if (holding || btn.classList.contains('is-done')) return;
    holding = true;
    set('is-holding', 'Keep holding…');
    timer = setTimeout(() => set('is-armed', 'Release to delete'), dur);
  };
  const end = (commit) => {
    if (!holding) return;
    holding = false;
    clearTimeout(timer);
    if (commit && btn.classList.contains('is-armed')) {
      set('is-done', 'Deleted');
      btn.dispatchEvent(new CustomEvent('ux-hold-to-confirm', { bubbles: true }));
      reset = setTimeout(() => set('', idle), 1800); // demo only: a real app removes the item
    } else set('', idle);
  };
  const down = (e) => { if (e.button === 0) { btn.setPointerCapture(e.pointerId); start(); } };
  const up = (e) => {
    // Released outside the button counts as cancel, like a normal click.
    const r = btn.getBoundingClientRect();
    end(e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom);
  };
  const cancel = () => end(false);
  const keydown = (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); start(); } };
  const keyup = (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); end(true); } };
  const menu = (e) => e.preventDefault(); // stop the long-press menu on touch
  const on = [['pointerdown', down], ['pointerup', up], ['pointercancel', cancel], ['blur', cancel], ['keydown', keydown], ['keyup', keyup], ['contextmenu', menu]];
  on.forEach(([t, f]) => btn.addEventListener(t, f));
  return () => { clearTimeout(timer); clearTimeout(reset); on.forEach(([t, f]) => btn.removeEventListener(t, f)); };
}
