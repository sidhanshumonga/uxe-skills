// Rolls to a random face (or opts.value). Calls onResult(n) when the die lands.
function mount(root, { onResult = () => {} } = {}) {
  const btn = root.matches('.ux-dice-roll') ? root : root.querySelector('.ux-dice-roll');
  const sr = btn.querySelector('.ux-dice-roll-sr');
  const FACE = { 1: [0, 0], 2: [90, 0], 3: [0, -90], 4: [0, 90], 5: [-90, 0], 6: [0, 180] };
  let x = -20, y = 30, t;
  const roll = (n = 1 + Math.floor(Math.random() * 6)) => {
    const [fx, fy] = FACE[n];
    const nx = fx - 15 + 360 * (2 + Math.round(Math.random())), ny = fy + 20 + 360 * 2;
    btn.style.setProperty('--sx', (x % 360) + 'deg'); btn.style.setProperty('--sy', (y % 360) + 'deg');
    btn.style.setProperty('--ex', nx + 'deg'); btn.style.setProperty('--ey', ny + 'deg');
    x = nx; y = ny;
    btn.classList.remove('is-rolling'); void btn.offsetWidth; btn.classList.add('is-rolling');
    clearTimeout(t); t = setTimeout(() => { sr.textContent = 'Rolled a ' + n; onResult(n); }, 1100);
  };
  const onClick = () => roll();
  btn.addEventListener('click', onClick);
  t = setTimeout(roll, 300);
  return () => { clearTimeout(t); btn.removeEventListener('click', onClick); };
}
