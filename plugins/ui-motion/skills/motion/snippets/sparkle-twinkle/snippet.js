// Spawns one sparkle every 220–520ms at a random spot over the word, and removes it when its animation ends.
function mount(root) {
  const el = root.matches('.ux-sparkle-twinkle') ? root : root.querySelector('.ux-sparkle-twinkle');
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};
  const C = ['#ffd166', '#ff5c8a', '#7c5cff', '#fff3b0'];
  let t;
  const spawn = () => {
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('viewBox', '0 0 68 68'); s.setAttribute('aria-hidden', 'true');
    s.innerHTML = '<path d="M34 0C36 22 46 32 68 34 46 36 36 46 34 68 32 46 22 36 0 34 22 32 32 22 34 0Z"/>';
    s.style.left = Math.random() * 100 + '%'; s.style.top = Math.random() * 100 + '%';
    s.style.setProperty('--s', 10 + Math.random() * 12 + 'px'); s.style.setProperty('--c', C[Math.floor(Math.random() * C.length)]);
    s.style.zIndex = Math.random() < .5 ? 0 : 2;
    s.addEventListener('animationend', () => s.remove());
    el.appendChild(s);
    t = setTimeout(spawn, 220 + Math.random() * 300);
  };
  spawn();
  return () => { clearTimeout(t); el.querySelectorAll('svg').forEach((s) => s.remove()); };
}
