// Newest toast is --k: 0 (front). Keeps 3 visible; older ones fade out and are removed.
function mount(root) {
  const el = root.matches('.ux-toast-stack') ? root : root.querySelector('.ux-toast-stack');
  const list = el.querySelector('ol'), btn = el.querySelector('button');
  const MSG = ['✅ Changes saved', '📦 Export ready', '👋 Ana joined', '🔔 2 new comments', '🚀 Deploy finished'];
  let n = 0;
  const push = () => {
    const li = document.createElement('li'); li.textContent = MSG[n++ % MSG.length]; list.appendChild(li);
    const all = [...list.children].filter((x) => !x.dataset.gone).reverse();
    all.forEach((x, k) => { x.style.setProperty('--k', k); x.style.zIndex = 10 - k; if (k > 2) { x.dataset.gone = ''; setTimeout(() => x.remove(), 400); } });
  };
  btn.addEventListener('click', push);
  const ts = [300, 900, 1500].map((d) => setTimeout(push, d));
  return () => { ts.forEach(clearTimeout); btn.removeEventListener('click', push); };
}
