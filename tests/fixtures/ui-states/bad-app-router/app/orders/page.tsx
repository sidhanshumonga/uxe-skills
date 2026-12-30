// Server Component page with no loading.tsx or error.tsx anywhere above it.
type Order = { id: string; number: string; total: string };

export default async function OrdersPage() {
  const res = await fetch('https://api.example.com/orders', { cache: 'no-store' });
  const orders: Order[] = await res.json();

  if (orders.length === 0) {
    return (
      <section>
        <p>Orders you place will appear here.</p>
        <a href="/shop">Browse the shop</a>
      </section>
    );
  }
  return (
    <ul>
      {orders.map((o) => (
        <li key={o.id}>
          <a href={`/orders/${o.id}`}>Order {o.number}</a> · {o.total}
        </li>
      ))}
    </ul>
  );
}
