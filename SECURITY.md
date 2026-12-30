# Security policy

uxe-skills ships instructions, small Node scripts and copyable UI snippets that AI coding agents run or paste into your projects. This page says exactly what runs, when, and with what access, and how to report a problem.

## Reporting a vulnerability

**Please don't open a public issue for security problems.** Email the maintainer at [sidhanshumonga28@gmail.com](mailto:sidhanshumonga28@gmail.com) with what you found, where (file and commit), steps to reproduce, and what an attacker could do. You'll get an acknowledgement within 72 hours and an update on the fix within 7 days, and credit in the release notes unless you'd rather stay anonymous.

Only the latest commit on `main` receives fixes.

## What runs on your machine

| Part | When it runs | What it reads | What it writes | Network |
|---|---|---|---|---|
| Lint hooks (`ui-motion`, `ui-forms`, `ui-a11y`) | Automatically after Claude edits a file, with a 10 s timeout | Only the file that was just edited, given by Claude Code on stdin | Nothing; prints findings for Claude to read | None |
| Static checkers (`lint-motion`, `lint-forms`, `lint-a11y`, `lint-copy`, `scan-states`, `scan-optimistic`, `search`) | When you or your agent run them | The files or folders you pass (skipping `node_modules`, build output and `.git`); for a Next.js `app/` page, `scan-states` also checks whether `loading.*` and `error.*` files exist in the folders between it and `app/` | Nothing | None |
| Browser checkers (`feel-check`, `measure-motion`) | When you or your agent run them | The URL or file you pass | A temporary Chrome profile, deleted afterwards | Loads only the page you point it at, in headless Chrome with its sandbox on |
| Snippets (`plugins/ui-motion/skills/motion/snippets`) | Only when an agent copies one into your project | — | — | None: snippets must not use the network, `eval` or cookies |

Every script is plain Node with no dependencies, so there is nothing to install and no package to be compromised. None of them sends telemetry.

**Browser checkers and the sandbox.** Chrome's sandbox stays on. As root (common in containers) Chrome refuses to start sandboxed, so `feel-check` stops and asks you to run as a normal user, or to pass `--no-sandbox` yourself if the container is disposable and you trust the page. It never disables the sandbox on its own.

**URLs in reports.** Both browser checkers print the page URL without credentials, query string or fragment, since those can hold tokens. Pass `--show-url` to print it in full.

## Updates and trust

Installing a plugin trusts its hooks and scripts, including future versions when the plugin updates. To limit that:

- Every change is merged only after the maintainer's review; code owners are set for hooks, scripts, snippets, CI and the marketplace manifest (`.github/CODEOWNERS`).
- Automated curation opens pull requests and never merges.
- CI pins its tools to reviewed versions, and Dependabot proposes updates to the GitHub Actions it uses.
- You can pin a plugin to a reviewed commit by installing from a fork or a tagged copy, and read the diff before updating.

## Contributed snippets

Snippets are executable HTML, CSS and JavaScript. `scripts/build.mjs` rejects obvious risks (network calls, `eval`, cookies, unscoped selectors, more than 6 KB), but a pattern check can't prove code is safe, so **every executable snippet gets a human review before merge**. On [uxe.fyi/skills](https://www.uxe.fyi/skills), previews run in `<iframe sandbox="allow-scripts">` frames with an opaque origin and a Content-Security-Policy that blocks all network requests.

If you find a way around any of this, please report it as above.

## Automated checks

The Security workflow scans the checked-out files and reachable Git history with Gitleaks on pull requests, pushes to main and Mondays. It redacts matches in logs. If a real credential is flagged, revoke or rotate it before removing it from the repository. Review any false positive before adding a narrowly scoped exception.

The plugin scripts have no npm dependencies. The workflow audits the pinned Claude CLI from validate.yml in a temporary npm project with install scripts disabled. High and critical advisories fail the check. If a plugin adds dependencies, add its lockfile to the audit too.
