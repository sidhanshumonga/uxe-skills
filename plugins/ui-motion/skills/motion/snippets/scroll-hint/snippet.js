// Fades the cue out after the first scroll of the page (or the nearest scroller you pass in).
function mount(root, { scroller = window } = {}) {
  const el = root.matches('.ux-scroll-hint') ? root : root.querySelector('.ux-scroll-hint');
  const hide = () => el.classList.add('is-gone');
  scroller.addEventListener('scroll', hide, { once: true, passive: true });
  return () => scroller.removeEventListener('scroll', hide);
}
