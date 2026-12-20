// The pill is a fixed 100px box moved with translateX and sized with scaleX. Moving between tabs runs three keyframes:
// the current tab, the span covering both tabs (leading edge has arrived), then the new tab.
function mount(root) {
  const el = root.matches('.ux-tabs-indicator') ? root : root.querySelector('.ux-tabs-indicator');
  const pill = el.querySelector('.ux-tabs-indicator-pill'), tabs = [...el.querySelectorAll('[role=tab]')];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const box = (l, w) => `translateX(${l}px) scaleX(${w / 100})`;
  let cur = tabs.find((t) => t.getAttribute('aria-selected') === 'true');
  pill.style.transform = box(cur.offsetLeft, cur.offsetWidth);
  const select = (next) => {
    if (next === cur) return;
    const a = [cur.offsetLeft, cur.offsetWidth], b = [next.offsetLeft, next.offsetWidth];
    const l = Math.min(a[0], b[0]), r = Math.max(a[0] + a[1], b[0] + b[1]);
    const end = box(...b);
    if (!reduce) pill.animate([{ transform: box(...a) }, { transform: box(l, r - l), offset: .45 }, { transform: end }], { duration: 380, easing: 'cubic-bezier(.6,0,.3,1)' });
    pill.style.transform = end;
    cur.setAttribute('aria-selected', 'false'); next.setAttribute('aria-selected', 'true'); cur = next;
  };
  const click = (e) => { const t = e.target.closest('[role=tab]'); if (t) select(t); };
  el.addEventListener('click', click);
  let i = 0; const demo = setInterval(() => select(tabs[++i % tabs.length]), 1300);
  const stop = () => clearInterval(demo); el.addEventListener('pointerdown', stop, { once: true });
  return () => { clearInterval(demo); el.removeEventListener('click', click); };
}
