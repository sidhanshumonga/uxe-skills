'use client';

// Covers every page below app/. retry() re-fetches the segment (Next.js 16.3+).
export default function OrdersError({ retry }: { error: Error; retry: () => void }) {
  return (
    <div role="alert">
      <p>Couldn't load your orders. Check your connection and try again.</p>
      <button onClick={() => retry()}>Try again</button>
    </div>
  );
}
