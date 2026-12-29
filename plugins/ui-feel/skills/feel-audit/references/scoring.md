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

Name detection uses DOM hints such as associated labels and ARIA names. Target checks generally sample the first three viewport heights, exempt inline links in longer text and labeled native checkboxes/radios. Focus checks compare selected styles and can miss custom indicators. The top document sample does not audit iframe content. Confirm findings manually using [the remediation guide](checks.md).

## Worked example

The bundled bad.html fixture can fail keyboard, names and layout, warn on targets and motion, and pass both load checks. That gives 0 + 0 + 0.5 + 0 + 1 + 1 + 0.5 = 3 out of 7, or 43/100. Fixing several layout problems can earn at most one point. The companion good.html can reach 100/100. Timings vary by machine.

## Supplemental probes

The JSON `supplemental` array and human-readable output include these findings separately. A supplemental failure also exits 1. A score of 100 can coexist with a failing drawer. The seven scoring groups and thresholds stay fixed.

- Focus obscured is automatic and uses the same forward Tab presses as the Keyboard row. A stop is listed when all nine points of a 3×3 grid, out to the element's edges, land on opaque content inside a fixed or sticky container that doesn't contain the stop (WCAG 2.2 SC 2.4.11, failure F110). It allows 600 ms for a smooth scroll before deciding. Partly covered stops and see-through or blurred covers pass, as 2.4.11 allows at AA. Covers with `pointer-events: none` aren't seen. It only tabs forward, so check Shift+Tab under sticky headers by hand. A finding warns and doesn't change the score.
- Early motion is automatic. During the reduced-motion reload, the checker records infinite CSS animations that start but no longer appear at the 1.5 second sample. Review transient loaders. Finite transitions and JavaScript-driven motion require separate inspection.
- `--narrow` resizes the reloaded tab to 320×720 and checks document width after 500 ms. More than one extra pixel fails. This is a resize check, not a fresh navigation. Run `--viewport 320x720` separately for initial-load behavior.
- `--drawer SELECTOR --panel SELECTOR` runs after reload, before resizing, and only on explicit request. It focuses and clicks one visible, enabled, non-form button. It checks that a collapsed modal opens, updates aria-expanded, moves focus inside, keeps Tab within the panel up to the configured limit and closes on Escape with focus restored. It allows 400 ms for each state change. A browser-chrome stop reported as body is ignored. Invalid selectors may cause a tool error. An absent or unsafe trigger skips the probe. Use only on a trusted, non-destructive menu. A normal inline disclosure does not require focus containment.
- `--selection '.filters button'` checks for aria-selected, aria-pressed or aria-checked. `--disclosure '.faq button'` checks aria-expanded. Scope each selector to relevant controls. These are state-presence checks, not checks of behavior or keyboard bindings.

Detector changes in plugin 0.4.0 can change scores on existing pages. The name heuristic no longer treats a field's placeholder, typed value or list of options as a label. Focus compares ancestor styles before and after focus, including border changes, instead of assuming any static wrapper shadow is a focus ring. Compare the same plugin revision when evaluating a fix.
