---
name: animate
description: Adds one purposeful animation to the user's UI from the ui-motion catalog. Run as /ui-motion:animate followed by what to animate, e.g. "/ui-motion:animate success state after the payment form submits".
argument-hint: "<what to animate, in plain words>"
---

# Animate

The user asked: **$ARGUMENTS**

1. Find the element in the codebase. If it's ambiguous, pick the most likely candidate and say which one you chose. Ask only if two candidates are equally likely.
2. Follow the `motion` skill in this plugin. Search with `node "${CLAUDE_PLUGIN_ROOT}/skills/motion/scripts/search.mjs" "<intent>"`, pick one snippet, and read the files in `${CLAUDE_PLUGIN_ROOT}/skills/motion/snippets/<id>/`.
3. If the request is listed under the snippet's `avoidWhen`, tell the user in one sentence and use the better fit.
4. Adapt the snippet to the project's stack and design tokens. Keep the reduced-motion block.
5. Wire up the trigger (event, mount, in-view or loop) the way the project already handles state.
6. Run `node "${CLAUDE_PLUGIN_ROOT}/skills/motion/scripts/lint-motion.mjs" <changed files>` and fix any errors.
7. Reply with what you added, where, and how to see it, in at most three lines.
