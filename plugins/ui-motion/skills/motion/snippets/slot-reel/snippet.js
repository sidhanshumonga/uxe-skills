// Spins to random symbols (1 in 4 spins is a forced win for the demo). Strips hold 4 loops of 6 symbols.
function mount(root, { onResult = () => {} } = {}) {
  const el = root.matches('.ux-slot-reel') ? root : root.querySelector('.ux-slot-reel');
  const reels = [...el.querySelectorAll('.ux-slot-reel-window > span')], sr = el.querySelector('.ux-slot-reel-sr'), btn = el.querySelector('button');
  const N = 6, SYM = ['cherry', 'lemon', 'bell', 'star', 'seven', 'grapes'];
  let t;
  const spin = () => {
    const win = Math.random() < .25, first = Math.floor(Math.random() * N);
    const res = reels.map(() => (win ? first : Math.floor(Math.random() * N)));
    reels.forEach((r, i) => { r.style.setProperty('--from', String(res[i])); r.style.setProperty('--to', String(res[i] + N * 3)); });
    el.classList.remove('is-spinning', 'is-win'); void el.offsetWidth; el.classList.add('is-spinning');
    clearTimeout(t);
    t = setTimeout(() => {
      reels.forEach((r, i) => { r.style.setProperty('--from', String(res[i])); r.style.setProperty('--to', String(res[i])); });
      el.classList.remove('is-spinning');
      const w = res.every((x) => x === res[0]); el.classList.toggle('is-win', w);
      sr.textContent = res.map((x) => SYM[x]).join(', ') + (w ? ' — you win!' : ''); onResult(res, w);
    }, 1850);
  };
  btn.addEventListener('click', spin);
  t = setTimeout(spin, 300);
  return () => { clearTimeout(t); btn.removeEventListener('click', spin); };
}
