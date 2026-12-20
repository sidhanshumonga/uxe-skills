// Copies data-copy (or the page URL), shows the check for 1.6s, announces "Copied".
function mount(root) {
  const btn = root.matches('.ux-copy-confirm') ? root : root.querySelector('.ux-copy-confirm');
  const label = btn.querySelector('.ux-copy-confirm-label');
  let t;
  const onClick = async () => {
    try { await navigator.clipboard.writeText(btn.dataset.copy || location.href); } catch {}
    btn.classList.add('is-copied'); label.textContent = 'Copied';
    clearTimeout(t); t = setTimeout(() => { btn.classList.remove('is-copied'); label.textContent = ''; }, 1600);
  };
  btn.addEventListener('click', onClick);
  return () => { clearTimeout(t); btn.removeEventListener('click', onClick); };
}
