# ui-forms

AI-generated forms usually work and still lose people: placeholders instead of labels, errors on the first keystroke, a disabled submit button that never says why, no autofill, and the wrong keyboard on phones. This plugin gives your agent the rules for forms people finish, and a linter that catches the common mistakes as they are written.

[Privacy policy](https://www.uxe.fyi/agent-skills/privacy)

## Install

```
/plugin install ui-forms --marketplace sidhanshumonga/uxe-skills
```

## Use

- Build or change a form and the `forms` skill loads on its own.
- `/ui-forms:audit-forms [path]` reviews existing forms and proposes fixes.

```bash
node plugins/ui-forms/skills/forms/scripts/lint-forms.js src/
```

The linter reads HTML, JSX, Vue and Svelte markup. It checks labels, `autocomplete`, input types and `inputmode`, disabled submit buttons and keystroke validation. It skips fields nobody can see or reach (honeypots, `hidden` and `display: none` inputs) and markup inside comments.
