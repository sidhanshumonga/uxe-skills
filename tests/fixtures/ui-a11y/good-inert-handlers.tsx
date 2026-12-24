// Patterns found in real apps that the linter used to flag wrongly.
const PREVIEW_START = /<!doctype html|<html[\s>]/i;
const template = `<html className={fonts}>`;

export function SearchField({ inputRef }) {
  return (
    <div className="field" onClick={() => { inputRef.current?.focus(); }}>
      <label htmlFor="q">Search</label>
      <input id="q" ref={inputRef} />
    </div>
  );
}

export function Row({ open }) {
  return (
    <li>
      <button type="button" onClick={open}>Open report</button>
      <span className="menu" onClick={(e: React.MouseEvent) => e.stopPropagation()}>
        <a href="/reports/1">View report</a>
      </span>
      <button type="button" disabled aria-hidden="true">Get code</button>
    </li>
  );
}

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
