export function Toolbar() {
  return (
    <div>
      <div className="btn" onClick={save}>Save</div>
      <button onClick={close}><XIcon /></button>
      <a onClick={open}>Open</a>
      <img src="/hero.png" />
      <span tabIndex={3}>x</span>
      <style>{`.btn:focus { outline: none }`}</style>
    </div>
  );
}
