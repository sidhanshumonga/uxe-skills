---
name: forms
description: Builds and fixes forms people actually finish, covering labels, input types, autofill, validation timing, error messages, focus management, submit states and multi-step flows. Use whenever a task adds or changes a form, input, sign-up, login, checkout, settings page, search field, validation logic, react-hook-form, Formik, zod schemas or error messages on fields.
---

# Forms

Every field costs the user effort. Ask for less, make each field easy to fill, and when something is wrong, say exactly how to fix it without losing what they typed.

## 1. Ask for less

- Remove every field you can't justify. Optional fields say "(optional)"; don't mark required ones with asterisks alone.
- One column. Group related fields under a short heading. Put the fields in the order people think of them (name, then email, then password).
- Don't split what users think of as one value (one full-name field unless you truly need parts; one phone field).
- Long forms: split into steps only when the steps are meaningful (Shipping → Payment), show progress, and keep data when moving back.

## 2. Fields: label, type, autofill, keyboard

Every field needs all four. The linter checks them.

| Need | Rule |
|---|---|
| **Label** | A visible `<label>` tied to the input (`for`/`htmlFor` + `id`, or wrapping). Placeholders are examples, never the label: they vanish while typing and are low-contrast. |
| **Type** | `type="email"`, `type="tel"`, `type="url"`, `type="search"`, `type="password"`. Don't use `type="number"` for codes, phone numbers, card numbers or ZIP codes; use `type="text" inputmode="numeric"` (numbers inputs drop leading zeros and scroll on wheel). |
| **Autofill** | `autocomplete` on every personal field: `name`, `given-name`, `email`, `tel`, `street-address`, `postal-code`, `country`, `cc-number`, `cc-exp`, `one-time-code`, `username`, `current-password`, `new-password`. Correct `name` attributes help too. |
| **Keyboard** | `inputmode` matches the content (`numeric`, `decimal`, `email`, `tel`, `url`), and `enterkeyhint` (`next`, `send`, `search`, `done`) where it helps. |

Also: help text goes under the label, linked with `aria-describedby`. Size inputs to their expected content (a ZIP field is short). Password fields get a show/hide toggle and allow paste.

## 3. Validation timing

- **Validate on blur, not on every keystroke.** Don't show "Invalid email" while someone is still typing it.
- **Once a field shows an error, re-validate it on every keystroke** so the error disappears the moment it's fixed.
- Validate on submit too, always, and on the server. The server's errors map back onto the same fields.
- Live feedback while typing is fine when it helps rather than scolds: password requirements ticking off, username availability, character counts near a limit.
- **Don't disable the submit button** until the form is valid. A greyed-out button gives no reason. Let them submit, then show every error at once.

## 4. Error messages

- Put the message **next to the field**, below it, in text (not only red borders or an icon), with `aria-invalid="true"` on the input and the message linked by `aria-describedby`.
- Say **what's wrong and how to fix it**, in plain words: "Enter an email like name@example.com", "Use 8 or more characters", "That card has expired. Check the date or use another card." Not "Invalid input", "Error" or "Field is required" alone.
- Don't blame: "Enter your phone number", not "You didn't enter a phone number".
- On submit with errors: show a short summary at the top for long forms ("2 fields need attention", each linking to its field), and **move focus to the first invalid field**.
- **Never clear what the user typed** because of an error, except password fields after a failed login.

## 5. Submitting

- The submit button says what happens ("Create account", "Pay $42.00"), not "Submit".
- On submit: keep the button's width, show progress inside it, prevent double submits, keep the form visible and editable state intact.
- On failure: keep every value, show the error where it applies (field-level if the server says which field, otherwise above the button), and keep the button enabled for retry.
- On success: say what happened and what's next, or go to the next screen. Don't leave a filled form on screen with a toast the user might miss.
- Pressing Enter in a single-line field submits. Make sure that works.

## 6. Accessibility and focus

- The whole form works with the keyboard alone, in visual order.
- Group radio buttons and checkboxes in `<fieldset>` with a `<legend>`.
- Required fields use `required` (or `aria-required="true"`) and say so in the label text.
- Error and success messages that appear after submit are announced (move focus, or a polite live region).
- Touch targets are at least 24×24 px (44×44 recommended on touch).
- Spam honeypots are hidden from everyone: `aria-hidden="true"`, `tabIndex={-1}`, `autocomplete="off"`, moved off-screen, and no label. A file input opened by a button can be `display: none` if the button has a clear name.

## 7. Build it

Use what the project uses (native forms, React Hook Form, Formik, TanStack Form, Zod, Valibot). Wiring examples are in `references/patterns.md`. Read only the section you need.

## 8. Verify

- Fill the form with the keyboard only, then with browser autofill.
- Tab out of an empty required field: the error appears on blur, not before. Fix it: the error clears as you type.
- Submit with two errors: focus lands on the first one, and a screen reader hears the message.
- Throttle the network and submit twice quickly: one request, values kept on failure.
- On a phone (or device emulation), each field opens the right keyboard.
- Run `node scripts/lint-forms.js <files>` (relative to this skill's folder) and fix the warnings or explain why you kept them.
