// Wraps the state change in document.startViewTransition; browsers without it just switch instantly.
function mount(root) {
  const el = root.matches('.ux-view-transition') ? root : root.querySelector('.ux-view-transition');
  const card = el.querySelector('.ux-view-transition-card');
  const flip = () => {
    const apply = () => card.setAttribute('aria-expanded', card.getAttribute('aria-expanded') !== 'true');
    document.startViewTransition ? document.startViewTransition(apply) : apply();
  };
  card.addEventListener('click', flip);
  const t = setInterval(flip, 1800);
  card.addEventListener('pointerdown', () => clearInterval(t), { once: true });
  return () => { clearInterval(t); card.removeEventListener('click', flip); };
}
