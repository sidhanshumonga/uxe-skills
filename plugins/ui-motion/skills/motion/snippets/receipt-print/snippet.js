function mount(root) {
  const el = root.matches('.ux-receipt-print') ? root : root.querySelector('.ux-receipt-print');
  const events = new AbortController();
  const { signal } = events;
  el.querySelector('button').addEventListener('click', () => {
    el.classList.remove('print');
    void el.offsetWidth;
    el.classList.add('print');
  }, { signal });
  return () => events.abort();
}
