---
name: interaction-a11y
description: Makes interactive UI usable with a keyboard, a screen reader, zoom and touch, covering focus visibility, focus management in dialogs, menus and route changes, semantic controls, accessible names, touch target sizes and live announcements. Use whenever a task builds or changes buttons, links, menus, dialogs, popovers, tabs, custom controls, drag and drop, toasts or navigation, or mentions accessibility, a11y, ARIA, WCAG, keyboard or focus.
---

# Interaction accessibility

Every control must be reachable, operable and understandable without a mouse and without sight. Start with native HTML; add ARIA only when no native element does the job. The rules follow WCAG 2.2 (level AA) and the WAI-ARIA Authoring Practices.

## 1. Use the real element

| You need | Use | Not |
|---|---|---|
| An action | `<button type="button">` | `<div onClick>`, `<a>` without `href` |
| Navigation | `<a href>` | `<button onClick={navigate}>` |
| On/off | `<button aria-pressed>` or `<input type="checkbox">` / `role="switch"` | a styled `div` |
| One of many | radio inputs in a `<fieldset>` | clickable `li`s |
| A dialog | `<dialog>` with `showModal()` | a positioned `div` without focus handling |
| A disclosure | `<details>`/`<summary>` or a button with `aria-expanded` | toggling `display` on click of a `div` |

Native elements bring focus, keyboard activation (Enter and Space), roles and states for free. If a custom element is unavoidable it needs `role`, `tabindex="0"`, key handlers for Enter and Space, and the right `aria-*` state, all of which the linter checks.

## 2. Focus is always visible

- Never remove the outline without replacing it. Use `:focus-visible` so mouse users don't see rings and keyboard users always do.
- The ring contrasts at least 3:1 against what's behind it; a 2px solid ring with `outline-offset: 2px` works on most surfaces.
- Focus is never hidden behind sticky headers (`scroll-margin-top` on targets) or under an open overlay.

```css
:where(a, button, input, select, textarea, [tabindex]):focus-visible { outline: 2px solid var(--focus, #2563eb); outline-offset: 2px; }
```

## 3. Focus goes somewhere sensible

| When | Move focus to | Return focus to |
|---|---|---|
| A dialog or sheet opens | The first field, or the dialog heading (`tabindex="-1"`) | The control that opened it, on close |
| A menu or popover opens | Its first item | The trigger, on Escape or selection |
| A route changes in an SPA | The new page's `<h1>` (`tabindex="-1"`) or a skip target, and announce the title | — |
| An item is deleted | The next item, or the list heading if it was the last | — |
| A form submit fails | The first invalid field or the error summary | — |
| Inline content expands | Stay on the trigger | — |

Modals trap focus (Tab cycles inside), close on Escape, and make the page behind inert (`<dialog>` with `showModal()` does all three; otherwise use the `inert` attribute on the rest of the page).

## 4. Keyboard support

- Everything that works with a pointer works with a keyboard: Tab/Shift+Tab between controls, Enter/Space to activate, Escape to close, arrow keys inside composite widgets (menus, tabs, radio groups, listboxes, grids) with one tab stop for the whole widget (roving `tabindex`).
- Tab order follows visual order. Never use positive `tabindex`.
- Hover-only content (tooltips, hover menus) also opens on focus, can be dismissed with Escape, and stays open while the pointer is over it.
- Drag and drop has a keyboard or button alternative (move up/down buttons, a "Move to…" menu).
- Provide a "Skip to content" link on pages with repeated navigation.

## 5. Every control has a name

- Icon-only buttons get `aria-label` (or visually hidden text). The name says the action: "Close dialog", "Delete invoice", not "Icon" or "Button".
- A button that already shows text (even from `<FormattedMessage>`, `<Trans>` or a label component) is named by that text. Don't add `aria-label` to it: that replaces the visible text for screen readers, and a name that doesn't contain the visible words fails WCAG 2.5.3 Label in Name, which breaks voice control.
- Images: meaningful ones get `alt` that says what matters; decorative ones get `alt=""`.
- Inputs get visible labels (see the `ui-forms` plugin for forms).
- Links say where they go out of context: not "Click here" or "Read more" alone.
- State is exposed: `aria-expanded`, `aria-pressed`, `aria-selected`, `aria-current="page"`, `aria-invalid`.

## 6. Size, zoom and motion

- Targets are at least 24×24 CSS px (WCAG 2.2, 2.5.8 Target Size (Minimum)), with 44×44 recommended on touch. Pad small icons rather than enlarging the glyph.
- Content works at 200% zoom and 320px width without horizontal scrolling. Never disable pinch zoom (`user-scalable=no`, `maximum-scale=1`).
- Text contrast is at least 4.5:1 (3:1 for large text and UI component boundaries).
- Respect `prefers-reduced-motion` (the `ui-motion` plugin covers this).

## 7. Announce changes that happen elsewhere

- Results counts, "Saved", toasts and async errors go in a polite live region (`role="status"` / `aria-live="polite"`) that exists before the message is inserted.
- Urgent errors that block the user use `role="alert"`, sparingly.
- Don't announce every keystroke or every spinner tick.

## 8. Patterns

Accessible dialog, menu button, tabs, toast region and route-change focus, in plain HTML and React, are in `references/patterns.md`. Read only the section you need.

## 9. Verify

- Unplug the mouse: complete the main task with Tab, Shift+Tab, Enter, Space, Escape and arrows. Focus is always visible and never lost to `<body>`.
- Open and close every dialog and menu: focus goes in, and comes back to the trigger.
- Zoom to 200% and narrow to 320px: nothing is cut off or overlapping.
- Run a screen reader on the key flow (VoiceOver: Cmd+F5; NVDA on Windows), or at least the browser's accessibility tree, and check every control's name and state.
- Run `node scripts/lint-a11y.js <files>` (relative to this skill's folder). For the running page, add axe (`@axe-core/playwright` or the browser extension) if the project allows it.
