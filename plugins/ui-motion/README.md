# ui-motion

Purposeful, accessible UI motion for AI coding agents. The plugin bundles a growing library of 100+ micro-interactions, the first ones lifted from shipped projects and every one linted and performance-measured (feedback, loading, entrances, surfaces, ambient and playful), the timing and performance rules behind them, and a lint hook that flags layout-triggering animations and missing `prefers-reduced-motion` handling right after Claude edits a file.

[Privacy policy](https://www.uxe.fyi/agent-skills/privacy)

## Install

```
/plugin install ui-motion --marketplace sidhanshumonga/uxe-skills
```

## Use

- Ask for motion normally ("make the save button feel responsive") and the `motion` skill loads on its own.
- `/ui-motion:animate <what to animate>` adds one animation from the catalog, adapted to your stack and design tokens.
- `/ui-motion:audit-motion [path]` reviews existing animations and reports **Fix now**, **Improve** and **Consider** findings.
- `/ui-motion:motion-perf <url>` measures the real cost of a page's motion in headless Chrome (CLS, displaced or hidden content, FCP/LCP delay, dropped frames, layout work), comparing the page with and without animations.

No setup is needed. The scripts are plain Node with no dependencies. The performance check also uses your installed Chrome and only loads the page you point it at.

Browse every snippet live at [uxe.fyi/skills](https://uxe.fyi/skills). Source and contributions: [github.com/sidhanshumonga/uxe-skills](https://github.com/sidhanshumonga/uxe-skills).
