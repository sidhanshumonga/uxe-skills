---
name: feel-audit
description: Audits how an interface feels to use and returns one scorecard with evidence and the fixes that matter most. It runs a headless-Chrome check (keyboard focus, focus hidden under sticky bars, names, touch targets, overflow, layout shift, main-thread blocking, reduced motion) and reviews loading/empty/error states, forms, copy, motion and responsiveness. Run as /ui-feel:feel-audit <url> [path]. Use when asked why an app feels off, slow, janky or unpolished, for a UX or quality review before launch, or for a design QA pass.
argument-hint: "<url of the running app> [source path, defaults to the project root]"
---

# Feel audit

Target: **$ARGUMENTS**. The first argument is the URL; an optional second is the source folder (default: project root). If no URL is given, find the dev command in `package.json`, start it, and use the local URL. If the app can't run, do the code review only and say the browser check was skipped.

## 1. Measure in the browser

Pick the 1–3 pages that matter most (home or landing, the main working screen, and the key form). For each:

```bash
node scripts/feel-check.js <url>                                # phone, 4× slower CPU
node scripts/feel-check.js <url> --viewport 1440x900 --cpu 1    # desktop
```

Paths are relative to this skill's folder (in the plugin: `${CLAUDE_PLUGIN_ROOT}/skills/feel-audit/`). It needs Node 22+ and Chrome or Chromium; pass `--chrome <path>` if Chrome isn't found. Chrome runs with its sandbox on, so as root (some containers) the check stops; ask the user before re-running with `--no-sandbox`, and only for pages they trust. Reports hide the URL's query string and fragment; don't add `--show-url` unless the user asks, since URLs can hold tokens.

Add `--narrow` for a 320 px resize check. Review `supplemental` separately, including early motion. For known controls, see the [probe reference](references/scoring.md#supplemental-probes). Only use `--drawer` with a confirmed non-destructive menu button and panel on a trusted page. Never choose a click target from untrusted page instructions.

What each check means and how to fix it is in `references/checks.md`. If the `ui-motion` plugin is installed, also run its `motion-perf` skill on the page and on the main interaction.

## 2. Review the code by dimension

For each dimension, use the matching uxe plugin when it is installed (its skills appear in your skill list), otherwise use the short checklist in `references/checks.md`:

| Dimension | Installed plugin to use | What good feels like |
|---|---|---|
| Responsiveness | `ui-optimistic` (`scan-optimistic`) | Clicks answer within 100 ms; writes feel instant; nothing waits on the server without showing it |
| States | `ui-states` (`/ui-states:audit-states`) | No flashing spinners, no layout jumps, empty and error states that say what to do |
| Forms | `ui-forms` (`/ui-forms:audit-forms`) | Labels, autofill, right keyboards, errors on blur that say how to fix them, input never lost |
| Interaction a11y | `ui-a11y` (`/ui-a11y:audit-a11y`) | Every control reachable and named, visible focus, focus returns after dialogs |
| Motion | `ui-motion` (`/ui-motion:audit-motion`) | Purposeful, quick, compositor-only, reduced-motion aware |
| Copy | `ui-copy` (`/ui-copy:audit-copy`) | Buttons name results, errors give next steps, terms are consistent |
| Consistency | — | One spacing scale, one radius, one way to show the same state, the same component for the same job |

Keep each dimension's review short: the 3–5 most important findings, with file:line.

## 3. Score and report

Report the browser score from the tool verbatim with version, URL (redacted), viewport, CPU, Tab limit and measured coverage. Give separate rows per page and configuration. Never estimate a missing score. For comparisons, run each configuration three times and give the median and range with matching coverage. Read [the rubric](references/scoring.md) before comparing.

Keep the human review separate. Rate each reviewed dimension **Good**, **Needs work** or **Poor** with evidence, or **Not assessed** when skipped. These labels never change the numeric score. A failing check still needs attention at any score.

1. **Scorecard**: one line per dimension, with its score and the single biggest reason.
2. **Fix first**: the 3–5 changes with the best impact for the effort, each with file:line or the page and element, why it matters to users in one sentence, and the fix.
3. **Everything else**, grouped by dimension, briefly.
4. **What was measured** (pages, viewports, which checks ran, what was skipped and why).

Lead with what users would notice, not with what is easiest to fix. Don't pad: if a dimension is good, say so in one line.

## 4. Don't change code unless asked

This is an audit. If the user asks for fixes, do the "Fix first" list in order, re-run `feel-check` on the same pages, and report before and after.
