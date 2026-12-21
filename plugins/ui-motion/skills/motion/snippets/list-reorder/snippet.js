// Re-sorts the list, then FLIPs each row from its old position to its new one (transform only),
// so people can follow where an item went. Rows that moved up glide over the ones moving down.
function mount(root) {
  const box = root.matches('.ux-list-reorder') ? root : root.querySelector('.ux-list-reorder');
  const list = box.querySelector('ol');
  const status = box.querySelector('[role="status"]');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const dur = parseFloat(getComputedStyle(box).getPropertyValue('--ux-dur')) || 420;
  const compare = {
    score: (a, b) => b.dataset.score - a.dataset.score,
    name: (a, b) => a.dataset.name.localeCompare(b.dataset.name),
  };
  const sort = (key) => {
    const rows = [...list.children];
    // Measure where rows are on screen (mid-glide included), then stop any glide in progress.
    const first = new Map(rows.map((r) => [r, r.getBoundingClientRect().top]));
    rows.forEach((r) => { r.getAnimations().forEach((a) => a.cancel()); r.classList.remove('is-moving'); });
    rows.slice().sort(compare[key]).forEach((r) => list.append(r));
    for (const r of rows) {
      const dy = first.get(r) - r.getBoundingClientRect().top;
      if (!dy) continue;
      if (reduce.matches) {
        // No travel: a short dip in opacity still marks which rows changed place.
        r.animate([{ opacity: 0.35 }, { opacity: 1 }], { duration: 200, easing: 'ease-out' });
        continue;
      }
      r.classList.toggle('is-moving', dy > 0);
      const a = r.animate(
        [{ transform: `translateY(${dy}px)` }, { transform: 'none' }],
        { duration: dur, easing: 'cubic-bezier(.2,.8,.2,1)' }
      );
      a.onfinish = () => r.classList.remove('is-moving');
    }
    status.textContent = `Sorted by ${key}`;
  };
  const onClick = (e) => {
    const btn = e.target.closest('button[data-sort]');
    if (!btn || btn.getAttribute('aria-pressed') === 'true') return;
    box.querySelectorAll('button[data-sort]').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
    sort(btn.dataset.sort);
  };
  box.addEventListener('click', onClick);
  return () => {
    box.removeEventListener('click', onClick);
    list.querySelectorAll('li').forEach((r) => r.getAnimations().forEach((a) => a.cancel()));
  };
}
