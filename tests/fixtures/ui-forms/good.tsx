export function Signup() {
  const form = useForm({ mode: 'onTouched', reValidateMode: 'onChange' });
  return (
    <form>
      <label htmlFor="email">Email</label>
      <input id="email" name="email" type="email" autoComplete="email" />
      <label>ZIP code <input name="zip" type="text" inputMode="numeric" autoComplete="postal-code" /></label>
      <label htmlFor="pw">Password</label>
      <input id="pw" type="password" name="password" autoComplete="new-password" />
      <button type="submit" disabled={isSubmitting}>Create account</button>
    </form>
  );
}
