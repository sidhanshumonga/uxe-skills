// Look-alikes of the allowed patterns that are still real problems.
export function Row({ remove, id, loading }) {
  return (
    <li>
      <div className="chip" onClick={(e) => { e.stopPropagation(); remove(id); }}>Remove</div>
      <button type="button" disabled={loading} aria-hidden="true">Save</button>
    </li>
  );
}

export default function RootLayout({ children }) {
  return (
    <html>
      <body>{children}</body>
    </html>
  );
}
