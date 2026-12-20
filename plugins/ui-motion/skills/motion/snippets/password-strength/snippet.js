// A simple length + variety score from 0–4. Swap in zxcvbn or your server's rules for real use.
function mount(root) {
  const el = root.matches('.ux-password-strength') ? root : root.querySelector('.ux-password-strength');
  const input = el.querySelector('input'), text = el.querySelector('.ux-password-strength-text');
  const words = ['Too short', 'Weak', 'Fair', 'Good', 'Strong'];
  const score = (v) => v.length < 6 ? 0 : Math.min(4, (v.length >= 10) + /[a-z]/.test(v) * /[A-Z]/.test(v) + /\d/.test(v) + /[^\w]/.test(v));
  const update = () => { const s = score(input.value); el.dataset.score = s; text.textContent = input.value ? words[s] : ''; };
  input.addEventListener('input', update); requestAnimationFrame(update);
  return () => input.removeEventListener('input', update);
}
