function mount(root) {
  const el = root.matches('.ux-card-fan') ? root : root.querySelector('.ux-card-fan');
  const events = new AbortController();
  const { signal } = events;
  const cards = el.querySelectorAll('button');
  for (const card of cards) {
    card.addEventListener('click', () => {
      const pick = card.getAttribute('aria-pressed') === 'false';
      for (const other of cards) other.setAttribute('aria-pressed', String(pick && other === card));
    }, { signal });
  }
  return () => events.abort();
}
