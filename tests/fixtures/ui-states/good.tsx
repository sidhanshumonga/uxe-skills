import { useQuery } from '@tanstack/react-query';
export function Invoices() {
  const { data, isPending, isError, refetch } = useQuery({ queryKey: ['inv'], queryFn: getInvoices });
  if (isPending) return <InvoiceSkeleton />;
  if (isError) return <InlineError onRetry={refetch} />;
  if (!data.length) return <EmptyState title="No invoices yet" />;
  return <ul>{data.map((i) => <li key={i.id}>{i.name}</li>)}</ul>;
}
