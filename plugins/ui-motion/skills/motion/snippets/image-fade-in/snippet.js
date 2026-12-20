// Marks the figure loaded when its image decodes. Cached images skip the fade.
function mount(root) {
  const figs = root.matches('.ux-image-fade-in') ? [root] : [...root.querySelectorAll('.ux-image-fade-in')];
  const offs = figs.map((fig) => {
    const img = fig.querySelector('img');
    const done = () => fig.classList.add('is-loaded');
    if (img.complete && img.naturalWidth) { fig.style.setProperty('--ux-dur', '0ms'); done(); return () => {}; }
    img.addEventListener('load', done, { once: true });
    return () => img.removeEventListener('load', done);
  });
  return () => offs.forEach((f) => f());
}
