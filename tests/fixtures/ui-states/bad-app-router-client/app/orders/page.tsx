'use client';

// A client page: useQuery doesn't suspend or throw by default, so the sibling loading.tsx and
// app/error.tsx never show. This page still needs its own loading and error states.
import { useQuery } from '@tanstack/react-query';

export default function OrdersPage() {
  const { data } = useQuery({ queryKey: ['orders'], queryFn: () => fetch('/api/orders').then((r) => r.json()) });
  if (!data?.length) return <p>Orders you place will appear here.</p>;
  return <ul>{data.map((o: { id: string; number: string }) => <li key={o.id}>Order {o.number}</li>)}</ul>;
}
