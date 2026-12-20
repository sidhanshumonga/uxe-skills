# Motion principles

These are the rules the catalog follows. Use them when writing new motion or reviewing existing motion.

## Purpose first

| Purpose | Example | Typical snippet |
|---|---|---|
| Confirm | "Saved", "Approved", "Paid" | `success-check`, `stamp-slam`, `pop-badge` |
| Reject | Wrong PIN, invalid field | `error-shake` (always with a message) |
| Orient | Where did this come from? | `bottom-sheet`, `stagger-reveal` |
| Wait | Loading, processing, AI thinking | `skeleton-shimmer`, `ai-read-sweep`, `typing-dots` |
| Signal state | Live, recording, new | `live-sonar`, `nav-hint` |
| Delight | Milestones, games, gifts | `confetti-burst`, `card-deal`, `envelope-open` |

If a proposed animation serves none of these, don't add it.

## Performance

- **Compositor-only:** `transform` (`translate`, `scale`, `rotate`) and `opacity`. These run off the main thread and never cause layout.
- **Cheap paint, fine in small areas:** `clip-path`, `stroke-dashoffset`, `color`, `background-color`.
- **Avoid animating:** `width`, `height`, `top`/`left`/`right`/`bottom`, `margin`, `padding`, `font-size` (layout), and `box-shadow`, `filter`, `background-position`, `border-radius` (heavy paint).
- To animate a shadow, fade the `opacity` of a pseudo-element that carries the shadow. To grow a bar, use `scaleX` with `transform-origin: left`.
- Use `will-change` only while animating, and on a handful of elements at most.
- Pause what nobody can see: `animation-play-state: paused` for off-screen loops, or start in-view effects with one shared `IntersectionObserver`.
- Use `font-variant-numeric: tabular-nums` for any number that changes, so digits don't jiggle.

## Timing

| Interaction | Duration | Easing |
|---|---|---|
| Press, hover, toggle | 100–200ms | `cubic-bezier(.2,0,0,1)` |
| Small enter or exit (badge, tooltip, toast) | 200–350ms | out: `cubic-bezier(.22,.61,.36,1)` |
| Surfaces (sheet, modal, drawer) | 300–500ms | spring in, quicker ease-in out |
| Celebrations | 500–1600ms, once | overshoot allowed |
| Ambient loops | ≥1.2s per cycle | `ease-in-out` or `linear` |

- Exits are about 30% faster than entrances.
- Stagger lists by 50–90ms per item, and stop staggering after ~8 items.
- Springs: sample them into CSS `linear()` rather than adding a JS physics library.

## Accessibility

- Always add `@media (prefers-reduced-motion: reduce)`. Remove movement, keep meaning: a toast still appears, it just doesn't slide.
- Functional timers (an undo window) keep running under reduced motion, because the deadline is real.
- Nothing should flash more than three times per second.
- Motion never replaces text: an error shake also needs an error message, and a "live" pulse needs a "Live" label.
- Hover-only motion needs a `:focus-visible` equivalent.
- Looping motion near text the user is reading must be avoidable (paused on hover, or stopped after a few cycles).

## Platform notes

- **iOS Safari** has no Vibration API. Haptics only work in native code (`.sensoryFeedback` in SwiftUI).
- **SwiftUI:** read `@Environment(\.accessibilityReduceMotion)` and fall back to `.easeOut(duration: 0.2)`.
- **React:** start animations in `useEffect`/`useLayoutEffect`, and return the snippet's cleanup. To replay a CSS animation, change the element's `key`.
- **Tailwind v4:** declare keyframes inside `@theme { --animate-x: ...; @keyframes ... }` or keep them in global CSS.
