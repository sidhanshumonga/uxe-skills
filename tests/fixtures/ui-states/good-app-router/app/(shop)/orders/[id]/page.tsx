// Nested segment: inherits the loading.tsx one folder up and app/error.tsx.
export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const order = await fetch(`https://api.example.com/orders/${id}`).then((r) => r.json());
  return (
    <article>
      <h1>Order {order.number}</h1>
      <p>{order.total}</p>
    </article>
  );
}
