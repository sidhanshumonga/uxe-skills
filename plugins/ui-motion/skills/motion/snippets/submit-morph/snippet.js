// Demo: click → busy for 1.2s → done for 1.5s → idle. Swap the timer for your real request.
function mount(root, { work = () => new Promise((r) => setTimeout(r, 1200)) } = {}) {
  const btn = root.matches('.ux-submit-morph') ? root : root.querySelector('.ux-submit-morph');
  const sr = btn.querySelector('.ux-submit-morph-sr');
  let t;
  const onClick = async () => {
    if (btn.classList.contains('is-busy')) return;
    btn.classList.add('is-busy'); btn.setAttribute('aria-busy', 'true'); sr.textContent = 'Sending';
    await work();
    btn.classList.replace('is-busy', 'is-done'); btn.removeAttribute('aria-busy'); sr.textContent = 'Sent';
    t = setTimeout(() => { btn.classList.remove('is-done'); sr.textContent = ''; }, 1500);
  };
  btn.addEventListener('click', onClick);
  return () => { clearTimeout(t); btn.removeEventListener('click', onClick); };
}
