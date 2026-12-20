// Toggles the vote and rolls the number up (or down when un-voting).
function mount(root) {
  const el = root.matches('.ux-vote-roll') ? root : root.querySelector('.ux-vote-roll');
  const btn = el.querySelector('button'), num = el.querySelector('.ux-vote-roll-num');
  const set = (next, down) => {
    const old = num.lastElementChild, neu = document.createElement('span');
    neu.textContent = next; neu.className = 'ux-vote-roll-in';
    num.classList.toggle('is-down', down);
    old.className = 'ux-vote-roll-out';
    num.appendChild(neu);
    old.addEventListener('animationend', () => old.remove(), { once: true });
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) old.remove();
  };
  const onClick = () => {
    const voted = el.classList.toggle('is-voted');
    btn.setAttribute('aria-pressed', voted);
    set(Number(num.lastElementChild.textContent) + (voted ? 1 : -1), !voted);
  };
  btn.addEventListener('click', onClick);
  return () => btn.removeEventListener('click', onClick);
}
