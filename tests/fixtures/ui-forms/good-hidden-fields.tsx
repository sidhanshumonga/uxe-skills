// Fields nobody sees or reaches need no label, and a comment that mentions
// <input type="email"> is not markup.
/**
 * Renders a raw <input type="date"> only on desktop.
 */
export function Waitlist({ name, onFiles }) {
  const fileRef = useRef(null);
  return (
    <form>
      <label htmlFor="email">Email</label>
      <input id="email" name="email" type="email" autoComplete="email" />
      {/* Honeypot: hidden from people and assistive tech, never focused. */}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute left-[-9999px]" />
      <input ref={fileRef} type="file" style={{ display: 'none' }} onChange={(e) => onFiles(e.target.files)} />
      <input ref={fileRef} type="file" className="hidden" />
      <button type="button" onClick={() => fileRef.current?.click()}>Attach a photo</button>
      <input type="hidden" name="plan" value="pro" />
      <label>
        <input type="radio" name={name} value="monthly" /> Monthly
      </label>
      <button type="submit">Join the waitlist</button>
    </form>
  );
}
