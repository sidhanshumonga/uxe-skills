// Slides the row out, removes it, then FLIP-animates the rows below into place (transform only).
function mount(root) {
  const list = root.matches('.ux-row-dismiss') ? root : root.querySelector('.ux-row-dismiss');
  const onClick = (e) => {
    const li = e.target.closest('button') && e.target.closest('li');
    if (!li) return;
    const below = [...list.children].filter((x) => x.compareDocumentPosition(li) & Node.DOCUMENT_POSITION_PRECEDING);
    const before = below.map((x) => x.getBoundingClientRect().top);
    li.classList.add('is-leaving');
    li.addEventListener('animationend', () => {
      li.remove();
      below.forEach((x, i) => { x.style.setProperty('--dy', before[i] - x.getBoundingClientRect().top + 'px'); x.classList.remove('is-shifting'); void x.offsetWidth; x.classList.add('is-shifting'); });
    }, { once: true });
  };
  list.addEventListener('click', onClick);
  return () => list.removeEventListener('click', onClick);
}
