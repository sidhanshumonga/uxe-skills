# UXE Skills listing kit

## GitHub About and marketplace short description

Eight open-source plugins for Claude Code and compatible agent skills for Codex, Cursor, Copilot and Gemini CLI. Audit interfaces in Chrome, catch missing UI states and choose from 100+ measured micro-interactions.

Use [Agent Skills](https://www.uxe.fyi/agent-skills?utm_source=uxe-skills) as the homepage and [the eight-plugin card](../.github/assets/agent-skills.png) as the GitHub social preview. Keep the existing topics and add `codex` and `cursor` (20 total).

## Directory copy

**UXE Skills · UI engineering for coding agents**

A checkout form loses its values after a failed save. A menu traps keyboard focus. A loading animation ignores reduced motion. Give your agent a way to spot these problems and check its fixes.

Start with ui-feel for a seven-part browser audit. Use ui-motion to explore 100+ examples and measure layout shifts and dropped frames. Pick ui-states, ui-forms, ui-a11y, ui-optimistic, ui-copy or ui-haptics for focused work on loading and recovery, forms, keyboard navigation, rollback, interface text and tactile feedback.

Free under MIT. Claude Code plugins include optional workflow integrations. Standalone skills omit plugin hooks. Browser measurements need Chrome and Node 22+. [Review permissions](../SECURITY.md) before installing.

| Asset | Screenshot | Silent walkthrough |
| --- | --- | --- |
| Compare two fixture reports, not a customer result | [Audit](media/agent-skills.png) | [Before and after](media/audit.mp4) |
| Choose a plugin and switch formats | [Directory](media/directory.png) | [Install options](media/directory.mp4) |

## Discovery check · 24 December 2026

- [Skills.sh](https://skills.sh/sidhanshumonga/uxe-skills) linked 14 skills from the repository page. [motion-perf](https://skills.sh/sidhanshumonga/uxe-skills/motion-perf) also resolved directly. Check these pages before submitting duplicates.
- [Skills Depository](https://skillsdepository.com/skills/gh-sidhanshumonga-uxe-skills/) has a dedicated entry using older motion-focused copy.
- Search also surfaced [Claude Skills Directory](https://skillhub.lashvin.com/catalogue/7/) and [HotSkills](https://hotskills.dev/new/). These lists move. Verify the owner and repository on submission day.
- No confirmed exact repository listing from public search on Agensi, SkillsMP, Claude Directory, Claude Marketplaces or Cursor Directory. Check publisher dashboards before submitting. No paid listing or submission is implied.

Use https://www.uxe.fyi/agent-skills?utm_source=agensi for Agensi. Replace the source with skills.sh, skillsmp, claude, claudemarketplaces, cursor, skillsdepository or hotskills as appropriate. Use only the canonical GitHub repository URL in source fields.

## Install verification

Run `bash scripts/test-install.sh` with Claude Code and the skills CLI (tested with skills 1.5.18) on PATH. It uses temporary profiles and a local checkout. It installs eight Claude plugins and compares each primary skill directory for four CLI targets. This tests packaging, not model responses, marketplace approval or editor runtime behavior.
