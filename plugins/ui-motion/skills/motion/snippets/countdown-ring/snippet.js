// Counts the label down once per second and calls onDone at zero.
function mount(root, { onDone = () => {} } = {}) {
  const el = root.matches('.ux-countdown-ring') ? root : root.querySelector('.ux-countdown-ring');
  const label = el.querySelector('span');
  let n = Number(getComputedStyle(el).getPropertyValue('--secs')) || 10;
  const t = setInterval(() => { n -= 1; label.textContent = n; if (n <= 0) { clearInterval(t); onDone(); } }, 1000);
  return () => clearInterval(t);
}
