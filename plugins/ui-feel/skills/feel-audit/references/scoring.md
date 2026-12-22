# Browser score · ui-feel/1

Use this as a repeatable lab check for one page, viewport and CPU setting. It cannot certify accessibility or predict satisfaction. Manually review task completion, content, recovery, responsiveness and assistive technology behavior alongside it.

## Calculation

Each row gets the worst observed level among its checks. Pass earns 1, warning 0.5, failure 0. A skipped row earns no points and contributes no denominator. Round 100 × earned points / measured rows to the nearest integer, with halves rounded up. With no rows the score is null. Always include measured rows out of seven. Never compare runs with different measured rows. A failure still exits 1 regardless of points. A completed check with only warnings or skips exits 0. Tool errors exit 2 without a score.

| Dimension | Warning | Failure |
| --- | --- | --- |
| Keyboard | Hidden, offscreen, lost focus or missing initial style sample | No reachable stop with controls present, or no detected focus style change on a visible stop |
| Names | — | At least one visible control without a detected name |
| Target size | 1–5 flagged targets under 24 CSS px on either axis | 6 or more |
| Layout | Sampled text under 12 px or fields under 16 px below 768 px viewport width | More than 1 px horizontal overflow or detected zoom restriction |
| Layout shift | Sum ≥ 0.01 | Sum ≥ 0.1 |
| Main thread | Blocking time ≥ 200 ms | Blocking time ≥ 600 ms |
| Reduced motion | Any running infinite animation on the reduced-motion reload | — |

Other measured results pass. No visible controls skips names and targets. Keyboard also skips if no stops are reached on such a page. Unsupported performance observers skip their respective rows. The JSON score includes the version, value, earned points, coverage and contributing check names. Use the top-level checks for evidence and raw for the samples.

## Repeat a measurement

1. Keep the build, data, Chrome version, machine and network conditions fixed. Use the same page and settings. By default Chrome emulates 390×844 at 4× CPU slowdown during load, then resets CPU for up to 40 Tab presses. Test desktop separately with `--viewport 1440x900 --cpu 1`.
2. Run three times per configuration. Report the median score, observed range and any intermittent failures. Keep failures visible even if the median improves. Compare the same rubric version and measured rows before and after a change.
3. Inspect the page 2.5 seconds after load. Shift is the sum of observed shifts excluding recent input. Blocking sums the excess over 50 ms per rounded long task since navigation. These are short lab samples rather than field Web Vitals. Check for infinite animations 1.5 seconds after the reduced-motion reload.

Name detection uses DOM hints including placeholders. Target checks generally sample the first three viewport heights, exempt inline links in longer text and labeled native checkboxes/radios. Focus checks compare selected styles and can miss custom indicators. The top document sample does not audit iframe content. Confirm findings manually using [the remediation guide](checks.md).

## Worked example

The bundled bad.html fixture can fail keyboard, names and layout, warn on targets and motion, and pass both load checks. That gives 0 + 0 + 0.5 + 0 + 1 + 1 + 0.5 = 3 out of 7, or 43/100. Fixing several layout problems can earn at most one point. The companion good.html can reach 100/100. Timings vary by machine.
