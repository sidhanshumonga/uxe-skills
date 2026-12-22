import { useQueryStates, parseAsString } from 'nuqs';

const STATUSES = ['draft', 'sent', 'paid'] as const;

// nuqs' useQueryStates keeps filters in the URL. It isn't a request, so there's nothing to load or fail.
export function StatusFilter() {
  const [{ status }, setParams] = useQueryStates({ status: parseAsString });
  return (
    <div role="group" aria-label="Status">
      {STATUSES.map((s) => (
        <button key={s} aria-pressed={status === s} onClick={() => setParams({ status: s })}>{s}</button>
      ))}
    </div>
  );
}
