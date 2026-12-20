---
name: audit-a11y
description: Reviews a codebase or folder for interaction accessibility problems (div buttons, unnamed icon buttons, missing or removed focus styles, lost focus after dialogs and route changes, keyboard traps, small targets, disabled zoom) and proposes fixes. Run as /ui-a11y:audit-a11y [path]. Use when asked for an accessibility review, a11y audit, keyboard check or WCAG pass.
argument-hint: "[path, defaults to the project root]"
---

# Audit interaction accessibility

Target: **$ARGUMENTS** (or the project root if empty).

1. Run the linter: `node "${CLAUDE_PLUGIN_ROOT}/skills/interaction-a11y/scripts/lint-a11y.mjs" <target>`.
2. Read `${CLAUDE_PLUGIN_ROOT}/skills/interaction-a11y/SKILL.md` for the rules.
3. Beyond the linter, read the components for dialogs, menus, popovers, tabs, toasts and routing and check:
   - focus moves in on open and back to the trigger on close; Escape closes
   - composite widgets use arrow keys with one tab stop
   - state attributes (`aria-expanded`, `aria-pressed`, `aria-selected`, `aria-current`) are set and kept in sync
   - async results, toasts and errors reach a live region
   - drag and drop has a keyboard alternative
   - touch targets under 24×24 px
4. If the app runs locally, do a keyboard-only pass of the main flow and note where focus is lost or invisible. If Playwright is available, run axe on the key pages and merge its results, removing duplicates.
5. Report findings grouped as **Fix now** (can't reach or operate something, no name, invisible focus, zoom disabled), **Improve** (focus order, announcements, target size) and **Consider**, with file:line and the pattern from `references/patterns.md` that fixes it. Mention the WCAG success criterion where it helps (for example 2.4.7 Focus Visible).
6. Don't edit files unless the user asks. If they do, fix "Fix now" first and re-run the linter.
