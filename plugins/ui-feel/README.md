# ui-feel

`/ui-feel:feel-audit` answers "why does this feel off?" with evidence. It loads the page in headless Chrome at phone size, tabs through it like a keyboard user, and checks what static review can't see. It then reviews the code for states, forms, copy, motion and responsiveness, and returns one scorecard with the few fixes that matter most.

[Privacy policy](https://www.uxe.fyi/agent-skills/privacy)

## Install

```
claude plugin marketplace add sidhanshumonga/uxe-skills
claude plugin install ui-feel@uxe-skills
```

It works on its own. With the other uxe plugins installed (`ui-motion`, `ui-states`, `ui-forms`, `ui-a11y`, `ui-copy`, `ui-optimistic`), the audit also runs their checkers.

## Use

```
/ui-feel:feel-audit http://localhost:3000
```

Or run the browser check directly (Node 22+ and Chrome, nothing to install). Chrome keeps its sandbox on; as root, pass `--no-sandbox` only in a disposable container for pages you trust. The URL's query string and fragment are hidden in output unless you pass `--show-url`.

```bash
node plugins/ui-feel/skills/feel-audit/scripts/feel-check.js http://localhost:3000 --json
```

## Reading the score

The [ui-feel/1 rubric](skills/feel-audit/references/scoring.md) gives each measured dimension 1 point for pass, ½ for warning or 0 for failure. A result of 3 points across 7 measured dimensions rounds to **43/100**. Always check the failures and coverage first. The score describes one browser sample. Manual findings stay separate.

Run the [example fixtures](../../tests/fixtures/ui-feel) from the repository root with Node 22+ and Chrome. The first intentionally exits 1.

```sh
node plugins/ui-feel/skills/feel-audit/scripts/feel-check.js tests/fixtures/ui-feel/bad.html
node plugins/ui-feel/skills/feel-audit/scripts/feel-check.js tests/fixtures/ui-feel/good.html
```

## Interaction probes

To check a known modal navigation menu on a trusted test page, run this from the repository root. Replace both selectors with the page's own selectors.

```sh
node plugins/ui-feel/skills/feel-audit/scripts/feel-check.js http://localhost:3000 \
  --narrow --drawer '.mobile-menu-toggle' --panel '.mobile-drawer' --json
```

Every run also lists Tab stops hidden behind opaque sticky headers, bottom bars or cookie banners (WCAG 2.4.11) as a supplemental warning; the fix is usually `scroll-padding` on `html`. The drawer probe clicks one button. Use only a confirmed menu opener, never a submit or destructive action. See the [probe reference](skills/feel-audit/references/scoring.md#supplemental-probes) for coverage and limitations.
