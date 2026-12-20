---
name: audit-motion
description: Reviews the motion in a codebase or folder for jank, accessibility gaps and misuse, then proposes fixes. Run as /ui-motion:audit-motion [path]. Use when asked to review, audit or improve animations.
argument-hint: "[path, defaults to the project root]"
---

# Audit motion

Target: **$ARGUMENTS** (or the project root if empty).

1. Run the linter from the `motion` skill: `node "${CLAUDE_PLUGIN_ROOT}/skills/motion/scripts/lint-motion.mjs" <target>`. It skips `node_modules`, build output and `.git`.
2. Read `${CLAUDE_PLUGIN_ROOT}/skills/motion/references/principles.md`.
3. Beyond the linter, look for:
   - animations with no purpose (see the purpose table in the principles)
   - durations that don't fit the interaction (sluggish presses, rushed sheets)
   - the same intent animated differently in different places, such as three different modal entrances
   - hover-only effects with no focus equivalent
   - loops next to text people read
4. Report findings grouped as **Fix now** (errors and accessibility gaps), **Improve** (performance and consistency) and **Consider** (taste), with file:line for each. For each fix, name the catalog snippet that solves it where one exists.
5. If the app can run locally, measure the key pages and interactions with the `motion-perf` skill (`node "${CLAUDE_PLUGIN_ROOT}/skills/motion-perf/scripts/measure-motion.mjs" <url> [--action click:<selector>]`) and include the measured impact next to the static findings.
6. Don't edit files unless the user asks. If they do, fix "Fix now" first and re-run the linter.
