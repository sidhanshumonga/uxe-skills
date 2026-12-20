// Demo: advances one step every 1.4s and loops. In an app, set data-step yourself.
function mount(root) {
  const el = root.matches('.ux-stepper-progress') ? root : root.querySelector('.ux-stepper-progress');
  const t = setInterval(() => { el.dataset.step = (Number(el.dataset.step) + 1) % 4; }, 1400);
  return () => clearInterval(t);
}
