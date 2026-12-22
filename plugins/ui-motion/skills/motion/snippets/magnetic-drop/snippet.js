function mount(root) {
  const el = root.matches('.ux-magnetic-drop') ? root : root.querySelector('.ux-magnetic-drop');
  const events = new AbortController();
  const { signal } = events;
  const input = el.querySelector('input');
  function reset() {
    el.classList.remove('over');
    el.style.removeProperty('--dx');
    el.style.removeProperty('--dy');
  }
  function select(file) {
    if (!file) return;
    el.querySelector('output').textContent = file.name;
    el.dispatchEvent(new CustomEvent('ux-file', { bubbles: true, detail: file }));
  }
  el.addEventListener('dragover', e => {
    if (!e.dataTransfer.types.includes('Files')) return;
    e.preventDefault();
    const r = el.getBoundingClientRect();
    el.classList.add('over');
    el.style.setProperty('--dx', ((e.clientX - r.left) / r.width - .5) * 40 + 'px');
    el.style.setProperty('--dy', ((e.clientY - r.top) / r.height - .5) * 24 + 'px');
  }, { signal });
  el.addEventListener('dragleave', e => {
    if (!el.contains(e.relatedTarget)) reset();
  }, { signal });
  el.addEventListener('drop', e => {
    e.preventDefault();
    reset();
    select(e.dataTransfer.files[0]);
  }, { signal });
  input.addEventListener('change', () => {
    select(input.files[0]);
    input.value = '';
  }, { signal });
  return () => events.abort();
}
