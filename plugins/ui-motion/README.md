# ui-motion

Purposeful, accessible UI motion for AI coding agents. The plugin bundles 29 production-tested micro-interactions (feedback, loading, entrances, surfaces, ambient and playful), the timing and performance rules behind them, and a lint hook that flags layout-triggering animations and missing `prefers-reduced-motion` handling right after Claude edits a file.

## Install

```
/plugin install ui-motion --marketplace sidhanshumonga/uxe-skills
```

## Use

- Ask for motion normally ("make the save button feel responsive") and the `motion` skill loads on its own.
- `/ui-motion:animate <what to animate>` adds one animation from the catalog, adapted to your stack and design tokens.
- `/ui-motion:audit-motion [path]` reviews existing animations and reports **Fix now**, **Improve** and **Consider** findings.

No setup is needed. The scripts are plain Node with no dependencies, and nothing reaches the network.

Browse every snippet live at [uxe.fyi/skills](https://uxe.fyi/skills). Source and contributions: [github.com/sidhanshumonga/uxe-skills](https://github.com/sidhanshumonga/uxe-skills).
