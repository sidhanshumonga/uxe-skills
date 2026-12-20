---
name: motion-perf
description: Measures what a page's animations actually cost: layout shift (CLS), content pushed around or hidden by motion, first and largest paint delay (FCP, LCP), dropped frames, layout and style work, and long tasks. It compares the page with motion against the same page with motion disabled. Use when asked whether animations hurt performance, Core Web Vitals or smoothness, to check for jank, or to verify motion work before shipping.
argument-hint: "<url | file.html> [--action click:<selector>]"
---

# Motion performance

Static review guesses; this measures. `scripts/measure-motion.mjs` loads the page twice in headless Chrome, once as-is and once with every CSS animation, transition and Web Animation disabled (plus `prefers-reduced-motion: reduce`). The difference between the two runs is the cost of the motion. It needs Node 22+ and Chrome or Chromium, and nothing else.

## Run it

The page must be reachable. Start the project's dev server if needed, then:

```bash
node scripts/measure-motion.mjs http://localhost:3000/                 # page load
node scripts/measure-motion.mjs http://localhost:3000/ --action click:'#save'   # an interaction
node scripts/measure-motion.mjs http://localhost:3000/ --action scroll  # scroll-triggered motion
node scripts/measure-motion.mjs dist/index.html                         # a static file
node scripts/measure-motion.mjs --snippet bottom-sheet                  # a ui-motion catalog snippet
```

Paths are relative to this skill's folder. Defaults simulate a mid-range phone: a 390×844 viewport and a 4× slower CPU. Use `--viewport 1440x900 --cpu 1` for desktop, `--duration <ms>` for long animations (default 3000), and `--runs 3` for a median when numbers vary. Add `--json` to get the full report, including the list of running animations.

Measure the page or state where the animation actually happens. For motion triggered by an event (a sheet, a toast, a success state), use `--action`. Otherwise the run only sees the page at rest.

## Read the report

| Metric | What it means | Fail when |
|---|---|---|
| **CLS** | Layout shift Chrome reports, caused by motion | +0.1 (warn at +0.01) |
| **Displacement** | Elements that aren't animating but get pushed around while something else animates. Chrome leaves many of these out of CLS, but users still see the jump. | ≥ 50 px (warn ≥ 8) |
| **Hidden content** | How much later above-the-fold text and images become visible because an entrance animation starts them at `opacity: 0` or delays them | +500 ms (warn +150) |
| **FCP / LCP** | First and largest paint, with motion versus without | +300 ms (warn +100) |
| **Frames** | Dropped frames and p95 frame time during the window (budget 16.7 ms) | ≥ 15% dropped (warn 5%) |
| **Layout** | Extra layouts per second, and their cost in ms of layout and style work | ≥ 20/s and ≥ 30 ms/s (warn 5/s) |
| **Main thread** | Extra blocking time from long tasks | +200 ms (warn +50) |
| **Animation** | Each running animation, classed as composite (GPU), light paint, heavy paint or layout | layout = fail, heavy paint = warn |

The script exits with 1 when the overall score is FAIL, so it can gate CI.

**Judge in context.** Hidden content is expected for things that appear on purpose after an event or on scroll (`success-check`, `stagger-reveal`). It's a real problem when it's the page's main content at load. A brief count-up re-laying out one contained number is fine; the same per-frame layout on a page-wide element is not.

## Fix what it finds

| Finding | Fix |
|---|---|
| Animation on `width`, `height`, `top`, `left`, `margin` or `padding` | Animate `transform` (`translate` or `scale`) instead. For a growing bar, use `scaleX` with `transform-origin: left`. |
| Displacement or CLS from something expanding | Reserve the space up front (fixed height or `aspect-ratio`), animate `transform`, or take the element out of flow (`position: absolute`, or an overlay). |
| Hidden content or a later LCP | Don't start primary content at `opacity: 0` or behind a delay. Fade it from 0.6 or slide it a few px from a visible state, and keep entrances under 300 ms with no delay above the fold. |
| `box-shadow`, `filter`, `background-position` | Put the effect on a pseudo-element and animate its `opacity` or `transform`. |
| Dropped frames with no costly CSS animation | It's JavaScript: look for `requestAnimationFrame` loops that set styles or read layout (`offsetWidth`, `getBoundingClientRect`) every frame. Batch reads before writes, set `transform`, or switch to CSS or the Web Animations API. |
| Too many layouts from text changing (counters, timers) | Add `contain: layout paint`, a fixed `min-width` and `font-variant-numeric: tabular-nums` to the changing element. |
| Focus or scroll jumps when opening a surface | Use `focus({ preventScroll: true })` when moving focus into something that's still animating in. |

After fixing, run the measurement again and report before and after numbers for the metrics that changed.

## Report back

Give the user:

- the overall score
- the impact column for the metrics that failed or warned, with the elements involved
- the fix for each one
- if you changed code, the re-measured numbers

Keep it to the findings. Don't paste the whole table when everything passes; one line is enough.
