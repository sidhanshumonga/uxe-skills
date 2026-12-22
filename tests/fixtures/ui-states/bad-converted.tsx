export function Rows({ index }) {
  const { data, isLoading, isError } = useQuery({ queryKey: ['rows'] });
  if (isLoading) return <Spinner />;
  if (isError) return <Retry />;
  return <ul>{Array.from(data).map(row => <li key={row.id}>{row.title}</li>)}</ul>;
}
