// A glob in a string looks like the start of a block comment; the code after it must still be scanned.
const icons = 'assets/*.svg';
export function removeAll(list: Item[]) {
  if (window.confirm('Delete every item in this list?')) api.deleteMany(list.map((i) => i.id));
}
/* end of file */
