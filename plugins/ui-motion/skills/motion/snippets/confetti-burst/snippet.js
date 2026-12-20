// mount(root) fires one burst and returns a cleanup function.
// root can be the .ux-confetti-burst element or any ancestor of it.
function mount(root) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};
  root = root.matches('.ux-confetti-burst') ? root : root.querySelector('.ux-confetti-burst') || root;
  const canvas = document.createElement('canvas');
  root.appendChild(canvas);
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const { width, height } = root.getBoundingClientRect();
  canvas.width = width * dpr;
  canvas.height = height * dpr;
  const ctx = canvas.getContext('2d');
  ctx.scale(dpr, dpr);
  const colors = ['#FF4D2E', '#FFD23F', '#3DDC84', '#6FD3FF', '#F4538A', '#2EBD85'];
  const parts = Array.from({ length: 90 }, () => ({
    x: width / 2, y: height / 2,
    vx: (Math.random() - 0.5) * 9, vy: Math.random() * -9 - 3,
    s: Math.random() * 6 + 4, r: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.3,
    c: colors[(Math.random() * colors.length) | 0],
  }));
  const start = performance.now();
  let raf = 0;
  const frame = (now) => {
    const t = (now - start) / 1600;
    ctx.clearRect(0, 0, width, height);
    for (const p of parts) {
      p.vy += 0.28; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.r += p.vr;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - t);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.r);
      ctx.fillStyle = p.c;
      ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2);
      ctx.restore();
    }
    if (t < 1) raf = requestAnimationFrame(frame); else canvas.remove();
  };
  raf = requestAnimationFrame(frame);
  return () => { cancelAnimationFrame(raf); canvas.remove(); };
}
