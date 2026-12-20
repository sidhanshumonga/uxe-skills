// Flips to heads or tails at random. onResult('heads' | 'tails').
function mount(root, { onResult = () => {} } = {}) {
  const btn = root.matches('.ux-coin-flip') ? root : root.querySelector('.ux-coin-flip');
  const sr = btn.querySelector('.ux-coin-flip-sr');
  let a = 0, t;
  const flip = () => {
    const heads = Math.random() < .5;
    const next = (Math.floor(a / 360) + 5) * 360 + (heads ? 0 : 180);
    btn.style.setProperty('--s', a + 'deg'); btn.style.setProperty('--e', next + 'deg'); a = next;
    btn.classList.remove('is-flipping'); void btn.offsetWidth; btn.classList.add('is-flipping');
    clearTimeout(t); t = setTimeout(() => { sr.textContent = heads ? 'Heads' : 'Tails'; onResult(heads ? 'heads' : 'tails'); }, 1200);
  };
  btn.addEventListener('click', flip);
  t = setTimeout(flip, 300);
  return () => { clearTimeout(t); btn.removeEventListener('click', flip); };
}
