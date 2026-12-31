export function EventTypeRow({ id, title }: { id: number; title: string }) {
  return (
    <li>
      <input id={`${id}`} type="checkbox" />
      <label htmlFor={`${id}`}>{title}</label>
    </li>
  );
}

export function TextInput({ id, ...rest }: { id: string; className?: string }) {
  // The caller renders <Label htmlFor={id}>; the label isn't in this file.
  return <input id={id} type="text" className={rest.className} />;
}

export function Coupon() {
  return (
    <div>
      <label htmlFor={"coupon"}>Coupon code</label>
      <input id="coupon" type="text" autoComplete="off" />
    </div>
  );
}
