# ui-feel

`/ui-feel:feel-audit` answers "why does this feel off?" with evidence. It loads the page in headless Chrome at phone size, tabs through it like a keyboard user, and checks what static review can't see. It then reviews the code for states, forms, copy, motion and responsiveness, and returns one scorecard with the few fixes that matter most.

## Install

```
/plugin install ui-feel --marketplace sidhanshumonga/uxe-skills
```

It works on its own. With the other uxe plugins installed (`ui-motion`, `ui-states`, `ui-forms`, `ui-a11y`, `ui-copy`, `ui-optimistic`), the audit also runs their checkers.

## Use

```
/ui-feel:feel-audit http://localhost:3000
```

Or run the browser check directly (Node 22+ and Chrome, nothing to install). Chrome keeps its sandbox on; as root, pass `--no-sandbox` only in a disposable container for pages you trust. The URL's query string and fragment are hidden in output unless you pass `--show-url`.

```bash
node plugins/ui-feel/skills/feel-audit/scripts/feel-check.js http://localhost:3000 [--viewport 1440x900 --cpu 1]
```

```
✗ Focus visible   4 of 19 focus stops show no visible change when focused (WCAG 2.4.7).
✗ Names           1 visible control(s) have no accessible name.
! Target size     3 control(s) are smaller than 24×24 px (WCAG 2.5.8); aim for 44×44 on touch.
✓ Overflow        No horizontal scrolling at 390px.
✓ Layout shift    CLS 0.002.
! Main thread     310 ms of blocking time during load at 4× CPU slowdown.
✓ Reduced motion  No infinite animations run with reduced motion on.
```
