// Counts dragenter/leave (children fire their own), checks data-accept, shows over/reject/done.
function mount(root) {
  const zone = root.matches('.ux-drop-zone') ? root : root.querySelector('.ux-drop-zone');
  const text = zone.querySelector('.ux-drop-zone-text');
  const input = zone.querySelector('input');
  const idle = text.innerHTML;
  const accept = (zone.dataset.accept || '').split(',').map((s) => s.trim()).filter(Boolean);
  const ok = (type) => !accept.length || !type || accept.some((a) => a.endsWith('/*') ? type.startsWith(a.slice(0, -1)) : type === a);
  let depth = 0, t;
  const no = 'Only images can go here';
  const set = (state, msg) => {
    zone.classList.remove('is-over', 'is-reject', 'is-done', 'is-refused');
    if (state) { void zone.offsetWidth; zone.classList.add(...state.split(' ')); }
    text.innerHTML = msg || idle;
  };
  const types = (dt) => [...(dt.items || [])].filter((i) => i.kind === 'file').map((i) => i.type);
  const onEnter = (e) => {
    if (!e.dataTransfer || ![...e.dataTransfer.types].includes('Files')) return;
    e.preventDefault();
    if (depth++) return;
    clearTimeout(t);
    types(e.dataTransfer).every(ok) ? set('is-over', 'Release to upload') : set('is-reject', no);
  };
  const onOver = (e) => { if (depth) { e.preventDefault(); e.dataTransfer.dropEffect = zone.classList.contains('is-reject') ? 'none' : 'copy'; } };
  const onLeave = () => depth && !--depth && set();
  const done = (files) => {
    const good = files.filter((f) => ok(f.type));
    if (!good.length) { set('is-reject is-refused', no); t = setTimeout(set, 1800); return; }
    set('is-done', good.length === 1 ? '1 file added' : good.length + ' files added');
    zone.dispatchEvent(new CustomEvent('ux-drop-zone-files', { bubbles: true, detail: good }));
    t = setTimeout(set, 2400);
  };
  const onDrop = (e) => { if (!depth) return; e.preventDefault(); depth = 0; done([...e.dataTransfer.files]); };
  const onChange = () => { if (input.files.length) done([...input.files]); input.value = ''; };
  const evs = [['dragenter', onEnter], ['dragover', onOver], ['dragleave', onLeave], ['drop', onDrop]];
  evs.forEach(([n, f]) => zone.addEventListener(n, f));
  input.addEventListener('change', onChange);
  return () => { clearTimeout(t); evs.forEach(([n, f]) => zone.removeEventListener(n, f)); input.removeEventListener('change', onChange); };
}
