---
name: microcopy
description: Writes and fixes interface copy (button and link labels, error and validation messages, empty states, toasts, confirmations, dialogs, tooltips, onboarding hints, loading and success messages) so it is short, specific and tells people what to do next. Use whenever a task adds or changes text users see in a UI, including i18n strings, or mentions UX writing, microcopy, error messages, labels or tone.
---

# Microcopy

Interface text has one job: help someone finish what they came to do. Be specific, be short, and always point to the next step.

## 1. The rules

1. **Name the result, not the mechanism.** "Create account", "Send invite", "Pay $42.00". Not "Submit", "OK", "Confirm" or "Click here".
2. **Say what happened and what to do next.** Every error, empty state and status message answers both.
3. **Use the user's words.** "Your invoices", not "Invoice entities". No codes, field names, `null` or stack traces in the UI.
4. **Be specific.** "Couldn't upload photo.jpg. It's over 10 MB." beats "Upload failed".
5. **Front-load the point.** The first three words carry the meaning; people skim.
6. **Don't blame, don't gush.** "That code has expired" not "You entered an expired code". No "Oops!", no "Awesome!" for routine actions, no exclamation marks in errors.
7. **Be consistent.** One term per concept across the product (don't mix "workspace", "team" and "org" for the same thing), one casing style (sentence case unless the product already uses title case), and the same verb from button to toast ("Archive" → "Archived").
8. **Cut.** Remove "please", "successfully", "simply", "just", and "in order to" unless they change the meaning. "Saved" says it.

## 2. By component

| Component | Pattern | Example |
|---|---|---|
| Primary button | Verb + object | "Create invoice" |
| Destructive button | The exact action | "Delete workspace", never "Yes" |
| Cancel | "Cancel", or what keeping means | "Keep editing" |
| Link | Where it goes | "See pricing", not "Learn more" alone |
| Field label | Noun, short | "Work email" |
| Help text | What to enter or why you ask | "We'll send receipts here." |
| Validation error | How to fix it | "Enter a date after today" |
| System error | What failed + what to do | "Couldn't load invoices. Check your connection and try again." |
| Empty state (first use) | What goes here + the action | "Invoices you send will appear here." + "Create invoice" |
| Empty state (no results) | Echo the query + a way out | "No invoices match "acme". Clear search" |
| Loading | What's happening, if over ~2 s | "Importing 240 contacts…" |
| Success toast | Past tense of the button verb + undo | "Invoice archived. Undo" |
| Confirmation dialog | Question naming the thing and consequence | "Delete "Q3 plan" for everyone? This can't be undone." |
| Tooltip | The name of an icon button, or one fact | "Duplicate" |
| Placeholder | An example, never instructions or the label | "name@company.com" |

## 3. Errors, in detail

- Structure: **[What failed]. [Why, if known and useful]. [What to do].** "Couldn't send the invite. That email is already on your team. Try a different address."
- Validation: say the rule as an instruction. "Use 8 or more characters", "Enter a 5-digit ZIP code".
- Permission: say who can help. "Only workspace admins can change billing. Ask Priya or another admin."
- Unknown failures: still give a next step, and an error ID people can quote. "Something went wrong on our side. Try again in a minute. If it keeps happening, contact support with code 7F3A."

## 4. Voice and tone

- Match the product's existing voice. Check a few existing screens and the README before writing new copy; don't invent a new personality.
- Tone flexes with the moment: neutral for routine, warm for success, calm and plain for errors and anything involving money or loss. Never jokey in errors.
- Address the user as "you". Use "we" for the product only when it acts ("We'll email you when it's ready").

## 5. Accessibility and i18n

- Icon-only buttons still need text: an `aria-label` that's the same verb a visible button would use.
- Don't rely on colour or position words ("the red button", "click below").
- Write full sentences for translation; don't build strings from fragments ("Delete " + count + " items"). Use the i18n library's plural rules.
- Leave room: translated text runs 30–40% longer.
- Use real typographic characters: `…` and curly quotes where the product does.

## 6. Verify

- Read each screen's text alone, top to bottom: can someone tell what this place is and what to do next?
- Trigger every error state and read the message. Does it say how to fix it?
- Run `node scripts/lint-copy.mjs <files>` (relative to this skill's folder) and fix or explain each warning.
- More before/after examples are in `references/examples.md`.
