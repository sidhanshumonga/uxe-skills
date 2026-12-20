// One shared IntersectionObserver; each group animates once, then is unobserved.
function mount(root) {
  const groups = root.querySelectorAll('[data-ux-stagger]');
  groups.forEach((g) => [...g.children].forEach((c, i) => c.style.setProperty('--i', i)));
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
  }, { rootMargin: '0px 0px -10% 0px' });
  groups.forEach((g) => io.observe(g));
  return () => io.disconnect();
}
