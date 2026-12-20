// Shows seconds (00–59) by default. Pass getValue() to show your own two-digit number.
function mount(root, { getValue = () => new Date().getSeconds() } = {}) {
  const el = root.matches('.ux-flip-clock') ? root : root.querySelector('.ux-flip-clock');
  const digits = [...el.querySelectorAll('.ux-flip-clock-digit')];
  const half = (cls, n) => { const b = document.createElement('b'); b.className = cls; b.dataset.n = n; return b; };
  const set = (d, n, animate) => {
    const old = d.dataset.v; if (old === n && d.firstChild) return; d.dataset.v = n;
    d.replaceChildren(half('t', n), half('b', animate ? old : n));
    if (!animate) return;
    const ft = half('t ft', old), fb = half('b fb', n);
    d.append(ft, fb);
    fb.addEventListener('animationend', () => { d.replaceChildren(half('t', n), half('b', n)); }, { once: true });
  };
  const tick = (animate) => String(getValue()).padStart(2, '0').split('').forEach((n, i) => set(digits[i], n, animate));
  tick(false);
  const t = setInterval(() => tick(true), 1000);
  return () => clearInterval(t);
}
