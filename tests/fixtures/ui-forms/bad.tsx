export function Signup() {
  const form = useForm({ mode: 'onChange' });
  return (
    <form>
      <input name="email" type="text" placeholder="Email" />
      <input name="zip" type="number" id="zip" />
      <input type="password" name="password" aria-label="Password" />
      <button type="submit" disabled={!isValid}>Submit</button>
    </form>
  );
}
