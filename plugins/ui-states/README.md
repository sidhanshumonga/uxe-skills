# ui-states

Every view that waits on data has at least four states: loading, empty, error and loaded. AI agents usually build the loaded one and leave the rest to chance. This plugin gives your agent the rules for the other three and a scanner that finds views that skip them.

[Privacy policy](https://www.uxe.fyi/agent-skills/privacy)

## Install

```
/plugin install ui-states --marketplace sidhanshumonga/uxe-skills
```

## Use

- Build or change anything that fetches data and the `states` skill loads on its own.
- `/ui-states:audit-states [path]` lists components that fetch data but don't handle loading, error or empty, then proposes fixes.

The scanner is plain Node with no dependencies:

```bash
node plugins/ui-states/skills/states/scripts/scan-states.js src/
```

It is a heuristic: it reads each component that fetches data and checks that the same file mentions a loading, error and (for lists) empty branch. Treat its output as a list of places to look, not a verdict.
