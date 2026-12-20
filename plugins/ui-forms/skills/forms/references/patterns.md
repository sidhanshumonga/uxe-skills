# Form patterns by stack

## Plain HTML field with help and error

```html
<div class="field">
  <label for="email">Work email</label>
  <p id="email-help" class="help">We'll send the invite here.</p>
  <input id="email" name="email" type="email" autocomplete="email" inputmode="email"
         required aria-describedby="email-help email-error" aria-invalid="false">
  <p id="email-error" class="error" hidden></p>
</div>
```

Show the error by filling `#email-error`, removing `hidden` and setting `aria-invalid="true"`.

## Blur first, then live (React Hook Form)

```tsx
const form = useForm<Values>({
  resolver: zodResolver(schema),
  mode: 'onTouched',          // first validation on blur
  reValidateMode: 'onChange', // after an error, re-check as they type
});
```

On submit with errors, React Hook Form focuses the first invalid field when `shouldFocusError` is true (the default). Make sure each input receives the `ref` from `register`.

## Field component with accessible error (React)

```tsx
function Field({ id, label, error, help, ...input }: FieldProps) {
  const describedBy = [help && `${id}-help`, error && `${id}-error`].filter(Boolean).join(' ') || undefined;
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {help && <p id={`${id}-help`}>{help}</p>}
      <input id={id} aria-invalid={!!error} aria-describedby={describedBy} {...input} />
      {error && <p id={`${id}-error`} className="error">{error}</p>}
    </div>
  );
}
```

## Zod messages that say how to fix it

```ts
const schema = z.object({
  email: z.string().min(1, 'Enter your email').email('Enter an email like name@example.com'),
  password: z.string().min(8, 'Use 8 or more characters'),
  zip: z.string().regex(/^\d{5}$/, 'Enter a 5-digit ZIP code'),
});
```

## Server errors back onto fields

```ts
const res = await createAccount(values);
if (!res.ok) {
  for (const [name, message] of Object.entries(res.fieldErrors ?? {})) form.setError(name as keyof Values, { message });
  if (res.formError) form.setError('root', { message: res.formError });
  form.setFocus(Object.keys(res.fieldErrors ?? {})[0] as keyof Values);
}
```

## Codes and numbers

```html
<input name="otp" type="text" inputmode="numeric" autocomplete="one-time-code" pattern="\d{6}" maxlength="6">
<input name="card" type="text" inputmode="numeric" autocomplete="cc-number">
<input name="amount" type="text" inputmode="decimal">
```

## Submit button that keeps its size

```tsx
<button type="submit" disabled={isSubmitting} aria-busy={isSubmitting} style={{ minWidth: '12ch' }}>
  {isSubmitting ? 'Creating account…' : 'Create account'}
</button>
```

Disabling while a request is in flight is fine (it prevents double submits). Disabling until valid is not.

## Error summary for long forms

```tsx
{errors.length > 0 && (
  <div role="alert" tabIndex={-1} ref={summaryRef}>
    <p>{errors.length} fields need attention</p>
    <ul>{errors.map((e) => <li key={e.name}><a href={`#${e.name}`}>{e.message}</a></li>)}</ul>
  </div>
)}
```
