# ui-copy

The words in an interface are part of the interaction. AI-written UIs default to "Submit", "Something went wrong", "No data" and "Are you sure?". This plugin gives your agent the rules for interface copy that tells people what happened and what to do next, plus a linter that flags the usual offenders.

[Privacy policy](https://www.uxe.fyi/agent-skills/privacy)

## Install

```
/plugin install ui-copy --marketplace sidhanshumonga/uxe-skills
```

## Use

- Write or change UI text (buttons, errors, empty states, toasts, dialogs, onboarding) and the `microcopy` skill loads on its own.
- `/ui-copy:audit-copy [path]` reviews the copy in a codebase and proposes rewrites.

```bash
node plugins/ui-copy/skills/microcopy/scripts/lint-copy.js src/
```
