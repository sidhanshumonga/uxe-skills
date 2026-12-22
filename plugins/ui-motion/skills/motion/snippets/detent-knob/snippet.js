function mount(root) {
  const el = root.matches('.ux-detent-knob') ? root : root.querySelector('.ux-detent-knob');
  const events = new AbortController();
  const { signal } = events;
  const input = el.querySelector('input');
  const output = el.querySelector('output');
  function update() {
    output.value = input.value;
    el.style.setProperty('--angle', (input.valueAsNumber - 5) * 27 + 'deg');
  }
  // CSS already positions the default mark. Avoid a transition on first paint.
  if (input.value !== output.value) update();
  input.addEventListener('input', update, { signal });
  let start, initial;
  input.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0) return;
    e.preventDefault();
    input.focus();
    input.setPointerCapture(e.pointerId);
    start = e.clientY;
    initial = input.valueAsNumber;
  }, { signal });
  input.addEventListener('pointermove', e => {
    if (!input.hasPointerCapture(e.pointerId)) return;
    const next = Math.min(10, Math.max(0, initial + Math.round((start - e.clientY) / 12)));
    if (next === input.valueAsNumber) return;
    input.valueAsNumber = next;
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }, { signal });
  input.addEventListener('lostpointercapture', () => {
    if (input.valueAsNumber !== initial) input.dispatchEvent(new Event('change', { bubbles: true }));
  }, { signal });
  return () => events.abort();
}
