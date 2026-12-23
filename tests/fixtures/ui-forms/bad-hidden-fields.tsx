// Looks hidden, but people can still see or reach these fields.
export function Contact() {
  return (
    <form>
      {/* Visible from md up, so it needs a label. */}
      <input type="email" name="email" autoComplete="email" className="hidden md:block" />
      {/* aria-hidden without tabIndex -1 is still focusable. */}
      <input type="text" name="company" aria-hidden="true" />
      <button type="submit">Send message</button>
    </form>
  );
}
