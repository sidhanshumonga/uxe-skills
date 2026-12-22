function mount(root) {
  const el = root.matches('.ux-tap-to-pay') ? root : root.querySelector('.ux-tap-to-pay');
  const events = new AbortController();
  const { signal } = events;
  const card = el.querySelector('button');
  const status = el.querySelector('output');
  let timer;
  card.addEventListener('click', () => {
    if (el.classList.contains('busy')) return;
    el.classList.remove('done');
    el.classList.add('busy');
    status.value = 'Reading…';
    const ms = parseFloat(getComputedStyle(el).getPropertyValue('--ux-dur')) || 900;
    timer = setTimeout(() => {
      el.classList.replace('busy', 'done');
      status.value = 'Demo complete ✓';
    }, ms);
  }, { signal });
  return () => { events.abort(); clearTimeout(timer); };
}
