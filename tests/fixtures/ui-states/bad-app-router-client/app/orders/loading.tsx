export default function Loading() {
  return (
    <ul aria-busy="true">
      {Array.from({ length: 6 }, (_, i) => <li key={i} className="h-12 rounded bg-neutral-100" />)}
    </ul>
  );
}
