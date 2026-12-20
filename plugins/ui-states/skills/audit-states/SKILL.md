---
name: audit-states
description: Reviews a codebase or folder for missing or weak loading, empty, error and partial states, then proposes fixes. Run as /ui-states:audit-states [path]. Use when asked to review loading states, empty states, error handling in the UI, or why a page flashes or jumps while loading.
argument-hint: "[path, defaults to the project root]"
---

# Audit states

Target: **$ARGUMENTS** (or the project root if empty).

1. Run the scanner: `node "${CLAUDE_PLUGIN_ROOT}/skills/states/scripts/scan-states.mjs" <target>`. It skips `node_modules`, build output and tests.
2. Read `${CLAUDE_PLUGIN_ROOT}/skills/states/SKILL.md` for the rules.
3. For each finding, open the file and its parent to confirm. Drop findings a parent already handles, and say you dropped them.
4. Beyond the scanner, look for:
   - spinners that show immediately with no delay, or skeletons that don't match the loaded layout
   - full-page skeletons on refetch when cached data exists
   - one app-wide error boundary instead of one per region
   - "No data", "Something went wrong" or raw status codes shown to users
   - failed submits that clear the form
   - empty states with no action, and filtered-empty that looks like first-use-empty
5. If the app runs locally, check one key page with the network throttled and one with the request blocked, and note what you saw.
6. Report findings grouped as **Fix now** (lost input, blank or broken states), **Improve** (flashes, layout jumps, vague copy) and **Consider**, with file:line for each and the pattern from `references/patterns.md` that fixes it.
7. Don't edit files unless the user asks. If they do, fix "Fix now" first and re-run the scanner.
