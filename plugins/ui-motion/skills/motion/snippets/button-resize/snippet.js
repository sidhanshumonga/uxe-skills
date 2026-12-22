function mount(root) {
  const el = root.matches('.ux-button-resize') ? root : root.querySelector('.ux-button-resize');
  const events = new AbortController();
  const { signal } = events;
  const button = el.querySelector('button');
  button.addEventListener('click', () => {
    const before = button.offsetWidth;
    const next = button.getAttribute('aria-pressed') !== 'true';
    button.classList.remove('swap');
    button.setAttribute('aria-pressed', String(next));
    button.querySelector('span').textContent = next ? '✓ Following' : '+ Follow';
    button.style.setProperty('--ratio', before / button.offsetWidth);
    button.classList.add('swap');
  }, { signal });
  return () => events.abort();
}
