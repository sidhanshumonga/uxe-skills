---
name: audit-forms
description: Reviews the forms in a codebase or folder for missing labels, broken autofill, wrong keyboards, premature validation, vague errors and lost input, then proposes fixes. Run as /ui-forms:audit-forms [path]. Use when asked to review a form, improve sign-up or checkout conversion, or fix form accessibility.
argument-hint: "[path, defaults to the project root]"
---

# Audit forms

Target: **$ARGUMENTS** (or the project root if empty).

1. Run the linter: `node "${CLAUDE_PLUGIN_ROOT}/skills/forms/scripts/lint-forms.mjs" <target>`.
2. Read `${CLAUDE_PLUGIN_ROOT}/skills/forms/SKILL.md` for the rules.
3. Find each form's validation and submit logic (schemas, `useForm`, submit handlers, server actions) and check:
   - when errors first appear (blur vs keystroke) and whether they clear as the user fixes them
   - error copy: does each message say how to fix it?
   - focus on submit with errors, and whether messages are linked with `aria-describedby` and `aria-invalid`
   - what happens to the values when the request fails
   - double-submit protection and the submit button's label
   - fields that could be removed or merged
4. If the app runs locally, fill one key form with the keyboard only and with a phone viewport, and note what you saw.
5. Report findings grouped as **Fix now** (missing labels, lost input, blocked paste, broken autofill), **Improve** (timing, copy, keyboards) and **Consider** (fewer fields, layout), with file:line and the fix from `references/patterns.md`.
6. Don't edit files unless the user asks. If they do, fix "Fix now" first and re-run the linter.
