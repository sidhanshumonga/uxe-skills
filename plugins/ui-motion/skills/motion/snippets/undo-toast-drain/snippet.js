// Commit the action when the bar finishes; cancel it on Undo.
function mount(root, { onCommit = () => {}, onUndo = () => {} } = {}) {
  const toast = root.querySelector('.ux-undo-toast-drain');
  const bar = toast.querySelector('.ux-undo-toast-drain-bar');
  const done = () => { onCommit(); toast.remove(); };
  const undo = () => { bar.removeEventListener('animationend', done); onUndo(); toast.remove(); };
  bar.addEventListener('animationend', done);
  toast.querySelector('button').addEventListener('click', undo);
  return () => bar.removeEventListener('animationend', done);
}
