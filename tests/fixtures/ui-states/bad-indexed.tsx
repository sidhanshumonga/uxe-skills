export function Rows({ index }) {
  const { data, isLoading, isError } = useQuery({ queryKey: ['rows'] });
  if (isLoading) return <Spinner />;
  if (isError) return <Retry />;
  return <ul>{data.pages[index].map(row => <li key={row.id}>{row.title}</li>)}</ul>;
}
