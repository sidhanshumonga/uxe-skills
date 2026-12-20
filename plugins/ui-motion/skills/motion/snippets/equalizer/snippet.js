function mount(root) {
  const el = root.matches('.ux-equalizer') ? root : root.querySelector('.ux-equalizer');
  const toggle = () => { const p = el.classList.toggle('is-playing'); el.setAttribute('aria-pressed', p); el.setAttribute('aria-label', p ? 'Pause' : 'Play'); };
  el.addEventListener('click', toggle);
  return () => el.removeEventListener('click', toggle);
}
