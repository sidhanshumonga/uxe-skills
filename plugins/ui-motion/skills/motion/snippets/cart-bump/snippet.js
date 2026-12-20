function mount(root) {
  const el = root.matches('.ux-cart-bump') ? root : root.querySelector('.ux-cart-bump');
  const count = el.querySelector('.ux-cart-bump-count');
  const onClick = () => { count.textContent = Number(count.textContent) + 1; el.classList.remove('is-bumped'); requestAnimationFrame(() => el.classList.add('is-bumped')); };
  el.querySelector('button').addEventListener('click', onClick);
  return () => el.querySelector('button').removeEventListener('click', onClick);
}
