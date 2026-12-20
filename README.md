# uxe-skills

**Skills and plugins that make AI-built UIs feel crafted.** From [uxe.fyi](https://uxe.fyi).

AI agents write working UI quickly, but the motion comes out generic: the same fade, the wrong duration, `transition: all`, and no reduced-motion handling. This repo gives your agent taste it can actually apply: a vetted library of micro-interactions from shipped products, the rules behind them, and a linter that catches janky motion the moment it's written.

**See every animation live → [uxe.fyi/skills](https://uxe.fyi/skills)**

## Install

**Claude Code** (plugin, includes the auto-lint hook):

```bash
claude plugin marketplace add sidhanshumonga/uxe-skills
claude plugin install ui-motion@uxe-skills
```

**Codex, Cursor, Copilot, Gemini CLI and others** (skill only, in the open Agent Skills format):

```bash
npx skills add sidhanshumonga/uxe-skills --skill motion
```

## What's inside

### `ui-motion` plugin

| Part | What it does |
|---|---|
| `motion` skill | Loads automatically when a task involves animation. It picks a catalog snippet, adapts it to your stack and tokens, and verifies it. |
| `/ui-motion:animate <what>` | "Add a success state after the payment form submits" becomes one purposeful, accessible animation. |
| `/ui-motion:audit-motion [path]` | Reviews existing motion for jank, accessibility gaps and inconsistency. |
| Lint hook | After every edit, flags layout-triggering animations, `transition: all` and missing `prefers-reduced-motion`. It exits silently when the file is clean. |

### The catalog: 29 snippets

| Category | Snippets |
|---|---|
| Feedback & delight | stamp slam · squash-and-stretch hop · error shake · badge pop · confetti burst · success check · spring arrival (SwiftUI + web) · tap press + haptic |
| Loading & progress | AI reading sweep · listening wave · undo toast with draining timer · eased count-up · flowing usage meter · typing dots · skeleton shimmer |
| Entrances & reveals | highlighter wipe · scroll stagger reveal · ornament draw-on · logo settle · Ken Burns |
| Playful | card deal · envelope open |
| Surfaces & navigation | spring bottom sheet · first-run nav hint |
| Ambient & attention | live sonar · shine sweep · breathing halo · seamless marquee · glitch text |

Every snippet:

- **Shipped first.** It comes from a real product and is credited to it.
- **Stays on the compositor.** It animates `transform` and `opacity`. Bars use `scaleX`, not `width`, and highlights move a pseudo-element, not `background-position`.
- **Respects reduced motion.** The movement goes, the meaning stays.
- **Is scoped.** Every class and keyframe is prefixed `ux-<id>`, so snippets never collide with your CSS or with each other.
- **Is small.** CSS + JS is under 6 KB, needs no dependencies, and any JS is an optional `mount(root)` that returns a cleanup function.

Springs are sampled into CSS `linear()` curves, so a sheet gets real spring physics with zero JavaScript.

## Use the tools without an agent

```bash
node plugins/ui-motion/skills/motion/scripts/search.mjs "undo after delete"
node plugins/ui-motion/skills/motion/scripts/lint-motion.mjs src/
```

## Contributing

Requests and submissions are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md). New snippets are also curated regularly and arrive as pull requests that a human reviews before merging.

## License

[MIT](LICENSE) © Sidhanshu Monga. Use the snippets anywhere. Credit is appreciated but not required.
