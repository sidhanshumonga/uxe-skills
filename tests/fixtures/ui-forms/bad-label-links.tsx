export function Newsletter({ id }: { id: string }) {
  return (
    <form>
      {/* The label points at a different id than the input has */}
      <label htmlFor={`${id}-email`}>Email</label>
      <input id="email" type="email" autoComplete="email" />

      <input id="coupon" type="text" placeholder="Coupon code" />
      <button type="submit">Subscribe</button>
    </form>
  );
}
