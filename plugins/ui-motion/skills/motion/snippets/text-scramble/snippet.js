function mount(root) {
  const el = root.matches('.ux-text-scramble') ? root : root.querySelector('.ux-text-scramble');
  const events = new AbortController();
  const { signal } = events;
  const out = el.querySelector('output');
  const codes = ['POOL-42', 'MINT-58', 'DUNE-07', 'LIME-31'];
  let index = 0, frame;
  el.querySelector('button').addEventListener('click', () => {
    cancelAnimationFrame(frame);
    const code = codes[++index % codes.length];
    const start = performance.now();
    const duration = parseFloat(getComputedStyle(el).getPropertyValue('--ux-dur')) || 480;
    const glyphs = 'ABCDEFGH23456789';
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    out.setAttribute('aria-busy', 'true');
    function draw(now) {
      const count = reduced ? code.length : Math.floor((now - start) * code.length / duration);
      out.textContent = Array.from(code, (c, i) => i < count || c === '-' ? c : glyphs[Math.floor(Math.random() * glyphs.length)]).join('');
      if (count < code.length) frame = requestAnimationFrame(draw);
      else out.setAttribute('aria-busy', 'false');
    }
    draw(start);
  }, { signal });
  return () => { events.abort(); cancelAnimationFrame(frame); };
}
