# ui-optimistic

Most actions succeed. Making the user wait for the server to say so is the single biggest reason an app feels slow. This plugin teaches your agent when to update the UI first, how to roll back honestly when a request fails, when to offer undo instead of a confirmation dialog, and how to build autosave people can trust.

[Privacy policy](https://www.uxe.fyi/agent-skills/privacy)

## Install

```
/plugin install ui-optimistic --marketplace sidhanshumonga/uxe-skills
```

## Use

- Ask for anything that writes data (like, add to cart, rename, reorder, delete, save) and the `optimistic` skill loads on its own.
- Scan for mutations without rollback and for confirmation dialogs that should be undo:

```bash
node plugins/ui-optimistic/skills/optimistic/scripts/scan-optimistic.js src/
```
