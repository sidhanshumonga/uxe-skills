# Accessible interaction patterns

## Dialog (native)

```tsx
function Dialog({ open, onClose, title, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const opener = useRef<Element | null>(null);
  useEffect(() => {
    const d = ref.current!;
    if (open && !d.open) { opener.current = document.activeElement; d.showModal(); }
    if (!open && d.open) { d.close(); (opener.current as HTMLElement | null)?.focus(); }
  }, [open]);
  return (
    <dialog ref={ref} aria-labelledby="dlg-title" onClose={onClose} onCancel={onClose}>
      <h2 id="dlg-title">{title}</h2>
      {children}
      <button type="button" onClick={onClose}>Close</button>
    </dialog>
  );
}
```

`showModal()` traps focus, makes the page inert and closes on Escape. Put `autoFocus` on the first field if there is one.

## Menu button

```html
<button type="button" aria-haspopup="menu" aria-expanded="false" aria-controls="m1" id="mb1">Options</button>
<ul role="menu" id="m1" aria-labelledby="mb1" hidden>
  <li role="menuitem" tabindex="-1">Rename</li>
  <li role="menuitem" tabindex="-1">Duplicate</li>
  <li role="menuitem" tabindex="-1">Delete</li>
</ul>
```

Keys: Enter/Space/ArrowDown on the button opens and focuses the first item; ArrowUp/ArrowDown move, Home/End jump, Escape closes and returns focus to the button, Tab closes and moves on. For simple action lists, a popover of plain buttons (no `role="menu"`) is acceptable and simpler.

## Tabs (roving tabindex)

```tsx
<div role="tablist" aria-label="Billing period" onKeyDown={onArrowKeys}>
  {tabs.map((t, i) => (
    <button key={t.id} role="tab" id={`tab-${t.id}`} aria-selected={i === active} aria-controls={`panel-${t.id}`}
            tabIndex={i === active ? 0 : -1} onClick={() => setActive(i)}>{t.label}</button>
  ))}
</div>
{tabs.map((t, i) => (
  <div key={t.id} role="tabpanel" id={`panel-${t.id}`} aria-labelledby={`tab-${t.id}`} hidden={i !== active} tabIndex={0}>{t.content}</div>
))}
```

ArrowLeft/ArrowRight move between tabs and activate them; Home/End jump to the ends.

## Toggle button

```tsx
<button type="button" aria-pressed={muted} onClick={() => setMuted(!muted)} aria-label="Mute notifications">
  <BellOffIcon aria-hidden="true" />
</button>
```

The label stays the same; `aria-pressed` carries the state.

## Live region for toasts and status

```tsx
// Render once at the app root, empty, so it exists before messages arrive.
<div role="status" aria-live="polite" className="sr-only">{statusMessage}</div>
```

```css
.sr-only { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; border: 0; }
```

## Route change focus (SPA)

```tsx
const h1 = useRef<HTMLHeadingElement>(null);
useEffect(() => { h1.current?.focus({ preventScroll: false }); }, [pathname]);
return <h1 ref={h1} tabIndex={-1}>{title}</h1>;
```

Next.js App Router already announces route changes; still move focus when the new page's main content should be the starting point.

## Skip link

```html
<a class="skip" href="#main">Skip to content</a>
<main id="main" tabindex="-1">…</main>
```

```css
.skip { position: absolute; left: 8px; top: -40px; } .skip:focus { top: 8px; }
```

## Keyboard alternative to drag and drop

Give each draggable item a handle button that opens a menu: "Move up", "Move down", "Move to top", or a "Move to…" list of destinations. Announce the new position in the live region ("Moved Invoice 12 to position 3 of 8").

## Small icon with a large target

```css
.icon-btn { inline-size: 44px; block-size: 44px; display: inline-grid; place-items: center; }
.icon-btn svg { inline-size: 18px; block-size: 18px; }
```
