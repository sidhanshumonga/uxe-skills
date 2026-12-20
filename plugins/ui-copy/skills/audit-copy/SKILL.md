---
name: audit-copy
description: Reviews the interface copy in a codebase or folder (buttons, links, errors, empty states, toasts, dialogs, locale files) for vague, inconsistent or blaming text and proposes rewrites. Run as /ui-copy:audit-copy [path]. Use when asked to review UX writing, microcopy, error messages or terminology.
argument-hint: "[path, defaults to the project root]"
---

# Audit copy

Target: **$ARGUMENTS** (or the project root if empty).

1. Run the linter: `node "${CLAUDE_PLUGIN_ROOT}/skills/microcopy/scripts/lint-copy.mjs" <target>`. If the project has locale files (`en.json`, `messages/*.json`, `.po`), include them.
2. Read `${CLAUDE_PLUGIN_ROOT}/skills/microcopy/SKILL.md` and `references/examples.md`.
3. Beyond the linter, collect and check:
   - **Terminology**: list every name used for the product's core objects and actions (for example workspace / team / org). Flag mixed terms.
   - **Casing**: sentence vs title case across buttons, headings and menus.
   - **Verb consistency** from button to progress to success message.
   - **Error coverage**: every error path the code can hit has a human message with a next step.
   - **Voice**: anything that breaks the product's existing tone.
4. Report findings grouped as **Fix now** (dead-end errors, programming values or codes shown to users, misleading labels), **Improve** (vague labels, inconsistency, blame) and **Consider** (tone, length), each with file:line, the current text and a proposed rewrite.
5. Don't edit files unless the user asks. If they do, change the strings in one pass and keep i18n keys stable.
