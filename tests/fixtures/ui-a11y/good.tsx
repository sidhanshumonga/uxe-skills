export function Toolbar() {
  return (
    <div>
      <button type="button" onClick={save}>Save</button>
      <button type="button" onClick={close} aria-label="Close dialog"><XIcon aria-hidden="true" /></button>
      <a href="/files">Open files</a>
      <img src="/hero.png" alt="" />
      <button type="button"><TrashIcon /><span className="sr-only">Delete invoice</span></button>
    </div>
  );
}
