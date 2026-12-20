// Demo only: gently auto-scrolls the article so the bar moves in a preview. Delete in real use: the bar is pure CSS.
function mount(root) {
  const el = root.matches('.ux-scroll-progress') ? root : root.querySelector('.ux-scroll-progress');
  const a = el.querySelector('article');
  let dir = 1;
  const t = setInterval(() => { a.scrollTop += dir * 2; if (a.scrollTop + a.clientHeight >= a.scrollHeight - 1) dir = -1; if (a.scrollTop <= 0) dir = 1; }, 30);
  a.addEventListener('pointerdown', () => clearInterval(t), { once: true }); a.addEventListener('wheel', () => clearInterval(t), { once: true, passive: true });
  return () => clearInterval(t);
}
