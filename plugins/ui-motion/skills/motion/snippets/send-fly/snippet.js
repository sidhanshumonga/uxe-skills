// Re-plays the flight on each click. Call only after the message is accepted.
function mount(root) {
  const btn = root.matches('.ux-send-fly') ? root : root.querySelector('.ux-send-fly');
  const onClick = () => { btn.classList.remove('is-sent'); requestAnimationFrame(() => btn.classList.add('is-sent')); };
  btn.addEventListener('click', onClick);
  return () => btn.removeEventListener('click', onClick);
}
