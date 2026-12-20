// Launch → 'Deployed' for 2s → back to idle. Hook your real deploy into onLaunch.
function mount(root, { onLaunch = () => {} } = {}) {
  const btn = root.matches('.ux-rocket-launch') ? root : root.querySelector('.ux-rocket-launch');
  const ts = [];
  const go = () => {
    if (btn.classList.contains('is-launching')) return;
    onLaunch(); btn.classList.add('is-launching');
    ts.push(setTimeout(() => btn.classList.add('is-done'), 1100));
    ts.push(setTimeout(() => btn.classList.remove('is-launching', 'is-done'), 3200));
  };
  btn.addEventListener('click', go);
  ts.push(setTimeout(go, 500));
  return () => { ts.forEach(clearTimeout); btn.removeEventListener('click', go); };
}
