# Browser checks and quick checklists

## feel-check results

| Check | Fails when | Usual cause | Fix |
|---|---|---|---|
| Focus visible | A Tab stop looks identical focused and unfocused | `outline: none` (or Tailwind `outline-none`) with no replacement | `:focus-visible { outline: 2px solid; outline-offset: 2px }`, or a ring on the wrapper with `:focus-within` |
| Focus hidden | Focus lands on something invisible or off-screen | Closed menus/drawers still in the tab order; visually hidden inputs | `inert` or `hidden` on closed panels; `display: none` instead of `opacity: 0` |
| Focus obscured (supplemental, warn) | A Tab stop is entirely covered by opaque fixed or sticky content (WCAG 2.2 SC 2.4.11) | Bottom tab bars, cookie banners and sticky headers that the browser doesn't know to scroll clear of | `html { scroll-padding: <header height> 0 <bottom bar height> }` (WCAG technique C43); or make the banner modal, or dismiss it |
| Focus lost | Focus drops to `<body>` mid-page | An element is removed or re-rendered while focused | Keep keys stable; move focus deliberately after removals |
| Names | A visible control has no accessible name | Icon-only buttons, inputs with no label | `aria-label` with the action; real `<label>` |
| Target size | A control is under 24×24 px (inline text links are exempt) | Bare icons, tight padding | Pad to 44×44 on touch, keep the glyph small |
| Overflow | Page wider than the screen | Fixed widths, long unbroken strings, `100vw` with a scrollbar | `max-width: 100%`, `min-width: 0` on flex children, `overflow-wrap: anywhere` |
| Text size | Text under 12px | Fine print, badges | 12px minimum; 14–16px for body |
| Input zoom | Field text under 16px on a phone | Small inputs; iOS Safari zooms on focus | `font-size: 16px` on inputs at mobile widths |
| Zoom | Pinch zoom disabled | `user-scalable=no`, `maximum-scale=1` | Remove both |
| Layout shift | CLS ≥ 0.1 (warn ≥ 0.01) | Images without size, late banners, web fonts, content inserted above | `width`/`height` or `aspect-ratio`, reserve space, `font-display: optional` or size-adjusted fallbacks |
| Main thread | ≥ 600 ms blocking at 4× CPU (warn ≥ 200) | Large hydration, heavy third-party scripts | Split code, defer non-critical scripts, move work off the main thread |
| Reduced motion | Infinite animations keep running with reduce | Loops without a reduced-motion block | `@media (prefers-reduced-motion: reduce) { animation: none }` |

`feel-check` does not measure colour contrast or screen-reader output. If Playwright is available in the project, add `@axe-core/playwright` for contrast and ARIA rules, and do one manual VoiceOver/NVDA pass on the key flow for launch audits.

## Quick checklists when a plugin isn't installed

**Responsiveness**
- Every click shows a response within 100 ms (pressed state, optimistic change, or in-control progress).
- Likes, toggles, renames and reorders update before the server answers, and roll back with a message on failure.
- Deletes use undo instead of "Are you sure?".

**States**
- Each data view handles loading, empty, error and refreshing.
- Indicators wait ~300 ms before showing and stay ~400 ms once shown; skeletons match the real layout.
- Errors say what failed and offer retry; input is never lost.

**Forms**
- Visible labels, correct `type`, `autocomplete` and `inputmode`.
- Errors on blur, cleared as the user types, saying how to fix it; focus moves to the first error on submit.
- Submit isn't disabled until valid; it names the result.

**Interaction accessibility**
- Real buttons and links; named icon buttons; visible focus; Escape closes; focus returns to the trigger.

**Motion**
- Only `transform` and `opacity`; 150–350 ms for UI; reduced motion handled; nothing animates the user is trying to read.

**Copy**
- Buttons name results; errors and empty states give a next step; one term per concept; one casing style.

**Consistency**
- Spacing, radii, shadows and type come from tokens; the same state looks the same everywhere; one dialog, one toast, one button component.
