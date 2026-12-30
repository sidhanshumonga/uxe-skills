# State patterns by stack

## Delay and minimum duration (any React app)

Avoids the spinner that flashes for 80 ms, and the one that blinks off right after appearing.

```tsx
import { useEffect, useRef, useState } from 'react';

// true only after `delay` ms of `active`, then stays true for at least `min` ms.
export function useDelayedFlag(active: boolean, delay = 300, min = 400) {
  const [shown, setShown] = useState(false);
  const since = useRef(0);
  useEffect(() => {
    if (active) {
      const t = setTimeout(() => { since.current = Date.now(); setShown(true); }, delay);
      return () => clearTimeout(t);
    }
    if (!shown) return;
    const left = Math.max(0, min - (Date.now() - since.current));
    const t = setTimeout(() => setShown(false), left);
    return () => clearTimeout(t);
  }, [active, delay, min, shown]);
  return shown;
}
```

## React Suspense + error boundary per region

```tsx
<section aria-labelledby="invoices-h">
  <h2 id="invoices-h">Invoices</h2>
  <ErrorBoundary fallbackRender={({ resetErrorBoundary }) => (
    <InlineError message="Couldn't load your invoices." onRetry={resetErrorBoundary} />
  )}>
    <Suspense fallback={<InvoiceListSkeleton rows={6} />}>
      <InvoiceList />
    </Suspense>
  </ErrorBoundary>
</section>
```

- Keep the heading outside the boundary so the frame never disappears.
- For transitions that refetch (filters, pagination), wrap the state update in `startTransition` so React keeps showing the old list instead of the fallback.

## Next.js App Router (Server Component pages)

A server `page.tsx` that awaits data gets its loading and error states from files next to it, not from code inside it:

```
app/orders/
  loading.tsx   skeleton of the orders layout; wraps page.tsx and every route below it in <Suspense>
  error.tsx     'use client'; wraps page.tsx and nested layouts in an error boundary
  page.tsx      async: awaits the data, renders the empty state itself
```

```tsx
// app/orders/error.tsx
'use client';
export default function OrdersError({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return <InlineError message="Couldn't load your orders." onRetry={() => retry()} />;
}
```

- `retry()` (Next.js 16.3+) re-fetches and re-renders the segment; on older versions the prop is `reset()`, which re-renders without re-fetching.
- `error.tsx` doesn't catch errors in the `layout.tsx` of its own folder; put it one level up for that, and use `app/global-error.tsx` only as the last resort for the root layout.
- `loading.tsx` replaces the whole page. When only one part is slow, render the rest and wrap that part in `<Suspense fallback={<Skeleton />}>` inside the page instead.
- These boundaries don't cover a `'use client'` page using `useQuery`, SWR or `fetch` in an effect: those don't suspend or throw by default, so handle the states in the component.
- The empty state still lives in `page.tsx`: an empty array is a success, not an error.

## TanStack Query

```tsx
const { data, isPending, isError, refetch, isFetching } = useQuery({ queryKey: ['invoices', filter], queryFn, placeholderData: keepPreviousData });
const showSkeleton = useDelayedFlag(isPending);

if (isPending) return showSkeleton ? <InvoiceListSkeleton /> : null;
if (isError) return <InlineError message="Couldn't load your invoices." onRetry={() => refetch()} />;
if (!data.length) return filter ? <NoMatches query={filter} onClear={clearFilter} /> : <EmptyInvoices onCreate={create} />;
return <InvoiceList items={data} refreshing={isFetching} />;
```

`isPending` is true only when there is no data yet; `isFetching` covers background refreshes. Use them for different UI.

## SWR

```tsx
const { data, error, isLoading, isValidating, mutate } = useSWR(key, fetcher, { keepPreviousData: true });
```

Same branching: `isLoading` (no data) → skeleton, `error` → inline error with `mutate()` as retry, empty array → empty state, `isValidating` with data → quiet refresh.

## Plain fetch (no library)

```js
async function load(region, url) {
  const t = setTimeout(() => region.setAttribute('aria-busy', 'true'), 300);
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(res.status);
    const items = await res.json();
    render(region, items.length ? listView(items) : emptyView());
  } catch {
    render(region, errorView({ retry: () => load(region, url) }));
  } finally {
    clearTimeout(t);
    region.removeAttribute('aria-busy');
  }
}
```

Style the skeleton with `[aria-busy="true"]` so the same attribute drives both the visual and the screen-reader state.

## Skeletons that match the layout

- Render the same component tree with placeholder blocks, not a separate generic skeleton, so sizes match by construction.
- Fix heights and aspect ratios (`aspect-ratio: 16 / 9` on image slots).
- Render as many rows as fit the viewport, not one and not fifty.
- If [`use-skelly`](https://github.com/sidhanshumonga/use-skelly) or a similar record-and-replay tool is in the project, prefer it: it captures the real layout.
- With `ui-motion` installed, `skeleton-shimmer` provides the shimmer with reduced-motion handling.

## Empty state component shape

```tsx
<EmptyState
  title="No invoices yet"
  body="Invoices you send will appear here, with their payment status."
  action={<Button onClick={create}>Create invoice</Button>}
/>
```

One title, one sentence, one primary action. Illustration optional.

## Inline error component shape

```tsx
<div role="alert" className="inline-error">
  <p>Couldn't load your invoices. Check your connection and try again.</p>
  <Button onClick={onRetry}>Try again</Button>
</div>
```

Use `role="alert"` only for errors that appear after a user action; for errors present on first render a plain region is enough.
