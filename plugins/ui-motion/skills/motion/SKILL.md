---
name: motion
description: Adds, changes or reviews UI animation and micro-interactions on the web (CSS, Tailwind, React) or in SwiftUI, using a vetted, growing library of 100+ snippets, each linted and performance-measured. Use whenever a task involves transitions, hover or press states, loading or skeleton states, success or error feedback, toasts, sheets, scroll reveals, or making a UI "feel alive".
---

# Motion

Pick a proven snippet before writing motion from scratch. Every snippet here shipped in a real product, is transform/opacity-first, handles `prefers-reduced-motion`, and is scoped under its own `.ux-<id>` class.

## 1. Decide whether to animate

Animate only to: confirm an action, show a change of state, explain where something came from or went, or make a wait feel shorter. If none applies, don't animate. When in doubt, skip it: no motion beats noisy motion.

## 2. Find the snippet

```bash
node scripts/search.mjs "<what the user wants, in plain words>"   # e.g. "undo after delete"
```

Paths are relative to this skill's folder. For an overview, read `references/catalog.md` (one line per snippet, grouped by purpose). Each snippet lives in `snippets/<id>/`:

- `meta.json`: when to use and avoid it, trigger, duration, credit
- `snippet.html` + `snippet.css`: the motion (always)
- `snippet.js`: an optional `mount(root)` that returns a cleanup function
- `snippet.swift`: optional SwiftUI version

Read only the files of the snippet you pick.

## 3. Adapt it to the project

1. **Match the stack.** Plain CSS → copy as is. CSS Modules or SCSS → keep the class names. Tailwind → put the `@keyframes` in the global CSS (or `@theme`) and apply it with `animate-[ux-id_520ms_...]`, or keep a small CSS file. React → run `mount` in `useEffect` and return its cleanup. SwiftUI → use `snippet.swift`.
2. **Use the project's tokens.** Swap colours, radii and fonts for existing design tokens. Never introduce a new palette.
3. **Tune with `--ux-dur`** instead of editing keyframes. Keep the easing unless the project has motion tokens.
4. **Keep the reduced-motion block.** Removing it is never acceptable.
5. **Respect `avoidWhen`.** If the user's case is listed there, say so and suggest the better snippet.

## 4. If nothing fits, write it by these rules

Read `references/principles.md` first. In short:

- Animate `transform` and `opacity` only. Move a pseudo-element instead of animating `width`, `top`, `box-shadow` or `background-position`.
- Durations: 100–200ms for press and hover, 200–350ms for small UI changes, 300–500ms for surfaces such as sheets and modals. Loops are slow (≥1.2s).
- Ease out for entering, ease in for leaving. Use springs (`linear()` curves) for physical surfaces.
- Every animation gets `@media (prefers-reduced-motion: reduce)` that removes the movement but keeps the meaning.
- Never block input while animating. Never animate something the user is trying to read.

## 5. Verify

Run the linter on every file you touched:

```bash
node scripts/lint-motion.mjs <changed files or folder>
```

Fix all errors. Warnings need a one-line reason if you keep them. When the plugin's hook is installed, this check also runs automatically after each edit.

For motion on a page users load or a flow they repeat, also measure it with the `motion-perf` skill (layout shift, hidden content, dropped frames) when the page can be served locally.

## Credit

Snippets are MIT licensed. When one ships largely unchanged, keep the one-line comment `/* motion: uxe.fyi/skills/<id> */` above it so others can find the source.
