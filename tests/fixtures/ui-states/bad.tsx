import { useQuery } from '@tanstack/react-query';
export function Invoices() {
  const { data } = useQuery({ queryKey: ['inv'], queryFn: getInvoices });
  return <ul>{data?.map((i) => <li key={i.id}>{i.name}</li>)}</ul>;
}
