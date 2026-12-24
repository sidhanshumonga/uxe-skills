# ui-a11y

Accessibility for the parts of a UI people *operate*: focus, keyboard, names, targets and announcements. AI agents routinely ship `div` buttons, icon buttons with no name, `outline: none` with nothing in its place, and dialogs that leave focus behind. This plugin teaches your agent the interaction rules and lints for the common mistakes right after each edit.

[Privacy policy](https://www.uxe.fyi/agent-skills/privacy)

## Install

```
/plugin install ui-a11y --marketplace sidhanshumonga/uxe-skills
```

## Use

- Build or change anything interactive and the `interaction-a11y` skill loads on its own.
- `/ui-a11y:audit-a11y [path]` reviews a codebase and proposes fixes.
- The lint hook runs after every edit and stays silent when the file is clean.

```bash
node plugins/ui-a11y/skills/interaction-a11y/scripts/lint-a11y.js src/
```

The linter is static, so it catches what can be seen in markup and CSS. It doesn't replace a screen-reader pass or a tool like axe on the running page.
