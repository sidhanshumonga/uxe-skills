function mount(root) {
  const btn = root.matches('.ux-balloon-float') ? root : root.querySelector('.ux-balloon-float');
  let t;
  const pop = () => { if (btn.classList.contains('is-popped')) return; btn.classList.add('is-popped'); t = setTimeout(() => btn.classList.remove('is-popped'), 1650); };
  btn.addEventListener('click', pop);
  return () => { clearTimeout(t); btn.removeEventListener('click', pop); };
}
