import { useQuery } from '@tanstack/react-query';

const COLUMNS = ['Name', 'Amount'];

// Loading and error are handled, and the header row maps a constant, but the fetched rows have no empty state.
export function InvoiceTable() {
  const { data, isPending, isError, refetch } = useQuery({ queryKey: ['inv'], queryFn: getInvoices });
  if (isPending) return <TableSkeleton />;
  if (isError) return <InlineError onRetry={refetch} />;
  const rows = data.invoices;
  return (
    <table>
      <thead><tr>{COLUMNS.map((c) => <th key={c}>{c}</th>)}</tr></thead>
      <tbody>{rows.map((r) => <tr key={r.id}><td>{r.name}</td><td>{r.amount}</td></tr>)}</tbody>
    </table>
  );
}
