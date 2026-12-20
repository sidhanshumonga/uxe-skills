# Contributing to uxe-skills

Thanks for helping AI-built UIs feel better. There are three ways to help.

## 1. Request an animation or a skill

Open an issue with [**Request an animation**](https://github.com/sidhanshumonga/uxe-skills/issues/new?template=1-request.yml). Describe the moment (for example "after a file finishes uploading"), not the effect. A link to a product that does it well helps a lot.

Requests are reviewed regularly. Well-described ones are often picked up by the daily curation run and arrive as a pull request.

## 2. Submit a snippet

1. Fork the repo and create `plugins/ui-motion/skills/motion/snippets/<your-id>/` with:
   - `meta.json` (copy an existing one, then edit every field)
   - `snippet.html`: the smallest markup that shows the effect
   - `snippet.css`: every selector starts with `.ux-<your-id>` and every `@keyframes` name starts with `ux-<your-id>`
   - `snippet.js` (optional): defines `function mount(root, options)` and returns a cleanup function. `root` may be the snippet's element or any ancestor, so look your element up with `root.querySelector`. No network, no cookies, no `eval`.
   - `snippet.swift` (optional): a SwiftUI equivalent that honours `accessibilityReduceMotion`.
2. Run `node scripts/build.mjs`. It validates your snippet and regenerates the catalog. Then run `node scripts/perf-catalog.mjs <your-id>`, which measures it in headless Chrome (needs Chrome installed).
3. Open a pull request using the template. Include a short screen recording if you can.

### The bar every snippet must clear

The build script enforces all of these, and CI runs it on every pull request:

- **Purposeful.** `useWhen` names a real moment, and `avoidWhen` is honest about misuse.
- **Compositor-first.** It animates `transform` and `opacity`. Layout properties (`width`, `top`, `margin` and so on) are rejected. Heavy paint (`box-shadow`, `filter`, `background-position`) is rejected too, so move a pseudo-element instead.
- **Accessible.** It has an `@media (prefers-reduced-motion: reduce)` block that keeps the meaning, plus ARIA where the motion carries state (`role="status"`, `aria-live`, `aria-busy`).
- **Scoped and small.** It's prefixed with `ux-<id>`, CSS + JS is under 6 KB, and there are no dependencies.
- **Credited.** `credit` names where it comes from. If you adapted someone else's work, link it and make sure its license allows that. Public CodePen pens are MIT.

### `meta.json` fields

| Field | Notes |
|---|---|
| `id` | kebab-case, same as the folder name |
| `category` | `feedback`, `loading`, `entrance`, `playful`, `surface` or `ambient` |
| `trigger` | `on-event`, `on-mount`, `in-view` or `loop` |
| `summary`, `useWhen`, `avoidWhen` | one sentence each, in plain language |
| `duration`, `easing` | what the snippet uses by default |
| `tags` | at least two search words, such as `toast` or `undo` |
| `credit` | `[{ "project": "name", "url": "optional" }]` |
| `author`, `added` | your name and the date (`YYYY-MM-DD`) |
| `usage` | optional: how to trigger it, or gotchas |

## 3. Propose a new skill or plugin

The marketplace has plugins for motion, states, forms, interaction accessibility, optimistic UI, microcopy, haptics and a feel audit. Improvements to any of them are welcome: a rule that's wrong, a pattern for another stack, or a checker that misses something or flags something it shouldn't. For a checker bug, add a failing case to `tests/fixtures/<plugin>/` and run `node scripts/test-checkers.mjs`.

For something new, open a [**skill proposal**](https://github.com/sidhanshumonga/uxe-skills/issues/new?template=2-skill-proposal.yml) describing the problem agents get wrong today and what "good" looks like.

New plugins live in `plugins/<name>/` and are listed in `.claude-plugin/marketplace.json`. Checkers are plain Node with no dependencies and come with a `bad` and a `good` fixture in `tests/fixtures/<plugin>/`. Check everything with `claude plugin validate .` and `node scripts/test-checkers.mjs --browser`.

## Security

Snippets, hooks and scripts run in other people's projects and agents. Keep them dependency-free, network-free and scoped, and read [SECURITY.md](SECURITY.md) for what each part may do. A snippet that needs the network, `eval`, storage or cookies won't be merged. Every executable change gets a human review from a code owner, even when the build passes.

## Review

Every change, including the automated daily curation, is merged only after a human review. Expect feedback on taste as well as code, and don't take it personally: restraint is the point of this catalog.

By contributing, you agree that your contribution is licensed under the [MIT License](LICENSE) and that you follow the [Code of Conduct](CODE_OF_CONDUCT.md).
