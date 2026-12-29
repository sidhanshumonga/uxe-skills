# UXE Skills · UI engineering for AI coding agents


[![Live gallery](https://img.shields.io/badge/live%20gallery-uxe.fyi%2Fskills-FF3D88)](https://www.uxe.fyi/skills)
[![Claude Code plugin](https://img.shields.io/badge/Claude%20Code-plugin-0B0B0A)](#install)
[![Agent Skills](https://img.shields.io/badge/Agent%20Skills-Codex%20%C2%B7%20Cursor%20%C2%B7%20Copilot-0B0B0A)](#install)
[![Validate](https://github.com/sidhanshumonga/uxe-skills/actions/workflows/validate.yml/badge.svg)](https://github.com/sidhanshumonga/uxe-skills/actions/workflows/validate.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-2EBD85)](LICENSE)

[![Eight open-source plugins for UX engineering](.github/assets/agent-skills.png)](https://www.uxe.fyi/agent-skills?utm_source=uxe-skills)

**Catch the details a working UI can still miss.** Give your agent eight plugins for motion, forms, accessibility, loading states, optimistic updates, copy, haptics and interface audits. Run the checkers against your own work.

- [Choose a plugin and copy an install command](https://www.uxe.fyi/agent-skills?utm_source=uxe-skills#plugins)
- [Try 100+ measured micro-interactions](https://www.uxe.fyi/skills)
- [Compare two sample audit reports](https://www.uxe.fyi/agent-skills?utm_source=uxe-skills#method) or [browse individual skills](https://skills.sh/sidhanshumonga/uxe-skills)

[Privacy policy](https://www.uxe.fyi/agent-skills/privacy) · [Claude Directory publisher checklist](docs/claude-directory.md)

## Install

**Claude Code** (plugin, includes the auto-lint hook):

```bash
claude plugin marketplace add sidhanshumonga/uxe-skills
claude plugin install ui-motion@uxe-skills
```

Add any of the others the same way:

```bash
claude plugin install ui-states@uxe-skills      # loading, empty and error states
claude plugin install ui-forms@uxe-skills       # forms people finish (with a lint hook)
claude plugin install ui-a11y@uxe-skills        # focus, keyboard, names, targets (with a lint hook)
claude plugin install ui-optimistic@uxe-skills  # instant writes, rollback, undo, autosave
claude plugin install ui-copy@uxe-skills        # interface microcopy
claude plugin install ui-haptics@uxe-skills     # haptics and UI sound
claude plugin install ui-feel@uxe-skills        # one audit across all of the above
```

**Codex, Cursor, Copilot, Gemini CLI and others** (skills only, in the open Agent Skills format):

```bash
npx skills add sidhanshumonga/uxe-skills --skill motion
```

The other skills install the same way: `states`, `forms`, `interaction-a11y`, `optimistic`, `microcopy`, `haptics-sound` and `feel-audit`.

## What's inside

### `ui-motion` plugin

| Part | What it does |
|---|---|
| `motion` skill | Loads automatically when a task involves animation. It picks a catalog snippet, adapts it to your stack and tokens, and verifies it. |
| `/ui-motion:animate <what>` | "Add a success state after the payment form submits" becomes one purposeful, accessible animation. |
| `/ui-motion:audit-motion [path]` | Reviews existing motion for jank, accessibility gaps and inconsistency. |
| `/ui-motion:motion-perf <url>` | **Measures** what the motion costs. It loads the page with and without animations in headless Chrome and reports layout shift (CLS), content pushed around or hidden by motion, FCP/LCP delay, dropped frames, layout work and long tasks, each with the fix. |
| Lint hook | After every edit, flags layout-triggering animations, `transition: all` and missing `prefers-reduced-motion`. It exits silently when the file is clean. |

### The catalog

<!-- catalog:start -->
**100+ animations**, each with a live demo and copyable code:

| Category | Animation | Use it for |
|---|---|---|
| Feedback & delight | [Notification bell ring](https://www.uxe.fyi/skills/bell-shake) | A new notification arriving while the user is on the page. |
| Feedback & delight | [Bookmark fill](https://www.uxe.fyi/skills/bookmark-fill) | Save-for-later, reading lists, wishlists. |
| Feedback & delight | [Dynamic button](https://www.uxe.fyi/skills/button-resize) | Follow controls or short two-state actions in a toolbar. |
| Feedback & delight | [Pointer ripple](https://www.uxe.fyi/skills/button-ripple) | Material-style buttons, list rows and cards that act as one big button. |
| Feedback & delight | [Cart bump](https://www.uxe.fyi/skills/cart-bump) | Add-to-cart, add-to-bag, adding items to any collection in the header. |
| Feedback & delight | [Checkbox draw](https://www.uxe.fyi/skills/checkbox-draw) | To-do items, consent boxes, multi-select lists. |
| Feedback & delight | [Confetti burst](https://www.uxe.fyi/skills/confetti-burst) | Milestones: first project shipped, payment done, level complete. |
| Feedback & delight | [Copy confirmation](https://www.uxe.fyi/skills/copy-confirm) | Copy buttons for code, links, invite codes and API keys. |
| Feedback & delight | [Detent knob](https://www.uxe.fyi/skills/detent-knob) | Gain controls and stepped adjustments with a short range. |
| Feedback & delight | [File drop zone](https://www.uxe.fyi/skills/drop-zone) | Upload areas for attachments, avatars, imports and media libraries, where people drag files in from the desktop. |
| Feedback & delight | [Error shake](https://www.uxe.fyi/skills/error-shake) | Wrong PIN, invalid field on submit, rejected drop target. |
| Feedback & delight | [Heart burst](https://www.uxe.fyi/skills/heart-burst) | Likes, favourites, saving something the user cares about. |
| Feedback & delight | [Hold to confirm](https://www.uxe.fyi/skills/hold-to-confirm) | Destructive or costly actions people trigger on purpose but rarely by accident: delete a project, end a call for everyone, discard a recording, send money from a mobile app. |
| Feedback & delight | [Field valid check](https://www.uxe.fyi/skills/input-valid) | Email, username and code fields that can be validated as you type. |
| Feedback & delight | [Drawn link underline](https://www.uxe.fyi/skills/link-underline) | Inline links in navigation and editorial text. |
| Feedback & delight | [List reorder](https://www.uxe.fyi/skills/list-reorder) | Sort and filter toggles on short lists, leaderboards after a score update, drag-to-reorder drops, a task moving to the top when it's starred. |
| Feedback & delight | [Magnetic button](https://www.uxe.fyi/skills/magnetic-button) | One hero call to action on a marketing page. |
| Feedback & delight | [Magnetic drop zone](https://www.uxe.fyi/skills/magnetic-drop) | Adding one attachment to a message or issue. |
| Feedback & delight | [Password strength meter](https://www.uxe.fyi/skills/password-strength) | Sign-up and change-password forms. |
| Feedback & delight | [Badge pop](https://www.uxe.fyi/skills/pop-badge) | Cart counts, unread badges, '+1', likes. |
| Feedback & delight | [Radio pop](https://www.uxe.fyi/skills/radio-pop) | Single-choice lists: plans, shipping options, answers. |
| Feedback & delight | [Receipt printer](https://www.uxe.fyi/skills/receipt-print) | Order confirmations and printable booking summaries. |
| Feedback & delight | [Swipe-away dismiss](https://www.uxe.fyi/skills/row-dismiss) | Clearing notifications, archiving inbox rows, removing list items. |
| Feedback & delight | [Autosave indicator](https://www.uxe.fyi/skills/save-indicator) | Editors and forms that save automatically. |
| Feedback & delight | [Send fly-away](https://www.uxe.fyi/skills/send-fly) | Send buttons in chat, email and feedback forms. |
| Feedback & delight | [Spring arrival + haptic](https://www.uxe.fyi/skills/spring-arrival) | Arriving at a goal: workout logged, streak kept, check-in done. |
| Feedback & delight | [Squash-and-stretch hop](https://www.uxe.fyi/skills/squash-hop) | Mascots, empty states, 'tap me' nudges, playful loaders. |
| Feedback & delight | [Stamp slam](https://www.uxe.fyi/skills/stamp-slam) | Approvals, 'done', 'verified', winning a round: one decisive moment per screen. |
| Feedback & delight | [Star rating fill](https://www.uxe.fyi/skills/star-rating) | Reviews, feedback prompts, rating a session. |
| Feedback & delight | [Submit button morph](https://www.uxe.fyi/skills/submit-morph) | Form submits and payments where the request takes a moment. |
| Feedback & delight | [Success check sequence](https://www.uxe.fyi/skills/success-check) | Payment or booking confirmation, account created, form sent. |
| Feedback & delight | [Tactile button](https://www.uxe.fyi/skills/tactile-button) | Momentary actions such as capture or push to talk. |
| Feedback & delight | [Tap press + haptic](https://www.uxe.fyi/skills/tap-haptic) | Primary buttons in mobile web apps and PWAs. |
| Feedback & delight | [Tap to pay](https://www.uxe.fyi/skills/tap-to-pay) | Product tours and contactless checkout tutorials. |
| Feedback & delight | [Theme switch reveal](https://www.uxe.fyi/skills/theme-toggle) | A light/dark switch in a header or settings panel, where the change should clearly come from the control that caused it. |
| Feedback & delight | [Spring toggle switch](https://www.uxe.fyi/skills/toggle-spring) | Settings and preferences that apply immediately. |
| Feedback & delight | [Vote count roll](https://www.uxe.fyi/skills/vote-roll) | Upvotes, likes counts, reaction counters. |
| Loading & progress | [AI reading sweep](https://www.uxe.fyi/skills/ai-read-sweep) | 'Analysing your video', 'Reading document', any wait where the content itself is the subject. |
| Loading & progress | [Button inline spinner](https://www.uxe.fyi/skills/button-spinner) | Buttons whose action takes a second or two and where the label should stay readable. |
| Loading & progress | [Eased count-up](https://www.uxe.fyi/skills/count-up) | Dashboard stats, results reveals, 'you saved ₹4,200'. |
| Loading & progress | [Countdown ring](https://www.uxe.fyi/skills/countdown-ring) | Resend-code timers, auto-advancing slides, timed quiz questions. |
| Loading & progress | [Bouncing dots](https://www.uxe.fyi/skills/dots-bounce) | Inline 'working on it' states in buttons, chat and small panels. |
| Loading & progress | [Download arrow](https://www.uxe.fyi/skills/download-arrow) | Download and export buttons. |
| Loading & progress | [Ellipsis dots](https://www.uxe.fyi/skills/ellipsis-dots) | Inline status text: 'Connecting…', 'Uploading…', 'Generating…'. |
| Loading & progress | [Flowing usage meter](https://www.uxe.fyi/skills/flow-meter) | Usage meters, uploads with unknown speed, 'syncing' bars. |
| Loading & progress | [Image fade-in](https://www.uxe.fyi/skills/image-fade-in) | Photo grids, avatars, article images: anything that loads after the layout. |
| Loading & progress | [Logo trace](https://www.uxe.fyi/skills/logo-trace) | A one-time brand reveal during a short startup. |
| Loading & progress | [Indeterminate bar](https://www.uxe.fyi/skills/progress-indeterminate) | Top-of-page or top-of-card loading where duration is unknown. |
| Loading & progress | [Progress ring](https://www.uxe.fyi/skills/progress-ring) | Uploads, onboarding completion, goals and quotas. |
| Loading & progress | [Pull-to-refresh spinner](https://www.uxe.fyi/skills/pull-spinner) | Mobile feeds and inboxes that refresh on pull. |
| Loading & progress | [Searching radar](https://www.uxe.fyi/skills/search-radar) | Searching nearby: devices, people, places, matches. |
| Loading & progress | [Skeleton shimmer](https://www.uxe.fyi/skills/skeleton-shimmer) | Content loads under ~3s where the layout is known. |
| Loading & progress | [Arc spinner](https://www.uxe.fyi/skills/spinner-arc) | Indeterminate waits of a second or more inside a card, panel or page. |
| Loading & progress | [Stepper progress](https://www.uxe.fyi/skills/stepper-progress) | Checkout, onboarding and multi-step forms. |
| Loading & progress | [Thinking shimmer text](https://www.uxe.fyi/skills/thinking-text) | AI responses, search, analysis: short indeterminate waits with a label. |
| Loading & progress | [Listening wave](https://www.uxe.fyi/skills/tick-wave) | Voice input, AI thinking, audio recording. |
| Loading & progress | [Typewriter line](https://www.uxe.fyi/skills/typewriter) | Hero taglines, empty states, an AI assistant's first prompt suggestion. |
| Loading & progress | [Typing dots](https://www.uxe.fyi/skills/typing-dots) | Chat, AI replies, collaborative presence. |
| Loading & progress | [Undo toast with draining timer](https://www.uxe.fyi/skills/undo-toast-drain) | Destructive actions you allow undoing: delete, archive, send. |
| Entrances & reveals | [Accordion reveal](https://www.uxe.fyi/skills/accordion-reveal) | FAQs, settings groups, filter panels built on <details>. |
| Entrances & reveals | [Card flip-in](https://www.uxe.fyi/skills/card-flip-in) | Revealing results: quiz answers, matched profiles, drawn cards. |
| Entrances & reveals | [Clip reveal](https://www.uxe.fyi/skills/clip-reveal) | Hero images, case-study covers, product shots. |
| Entrances & reveals | [Curtain reveal](https://www.uxe.fyi/skills/curtain-reveal) | Editorial titles, portfolio project names, section intros. |
| Entrances & reveals | [Fade up](https://www.uxe.fyi/skills/fade-up) | Sections, cards and text blocks appearing on load or route change. |
| Entrances & reveals | [Hero settle](https://www.uxe.fyi/skills/hero-settle) | Landing page hero sections. |
| Entrances & reveals | [Highlighter wipe](https://www.uxe.fyi/skills/highlighter-wipe) | The one phrase in a hero or result that matters most. |
| Entrances & reveals | [Ken Burns photo](https://www.uxe.fyi/skills/ken-burns) | Hero photos, invitations, story covers. |
| Entrances & reveals | [Letter cascade](https://www.uxe.fyi/skills/letter-cascade) | Short brand words, logos set in type, one-word celebratory titles. |
| Entrances & reveals | [Logo settle loop](https://www.uxe.fyi/skills/logo-settle) | Splash screens, brand loaders, 'connecting' states. |
| Entrances & reveals | [Ornament draw-on](https://www.uxe.fyi/skills/ornament-draw) | Invitations, certificates, editorial headers, section dividers. |
| Entrances & reveals | [Scale in](https://www.uxe.fyi/skills/scale-in) | Popovers, menus, chips and small panels opening from a trigger. |
| Entrances & reveals | [Scroll-linked fade](https://www.uxe.fyi/skills/scroll-fade) | Long-form pages, feature lists and case studies. |
| Entrances & reveals | [Slide-in list](https://www.uxe.fyi/skills/slide-in-list) | Search results, notifications, the first render of a short list. |
| Entrances & reveals | [Scroll stagger reveal](https://www.uxe.fyi/skills/stagger-reveal) | Feature grids, card lists, pricing tiers on marketing pages. |
| Entrances & reveals | [Tag cascade](https://www.uxe.fyi/skills/tag-cascade) | Skills lists, filter chips, interests, AI-suggested labels. |
| Entrances & reveals | [Word rise](https://www.uxe.fyi/skills/word-rise) | Hero headlines and section titles on marketing pages. |
| Playful | [Balloon pop](https://www.uxe.fyi/skills/balloon-float) | Celebration screens, empty states with personality, kids' apps. |
| Playful | [Card deal](https://www.uxe.fyi/skills/card-deal) | Card games, onboarding choices, 'pick one' moments. |
| Playful | [Card fan](https://www.uxe.fyi/skills/card-fan) | Small hands of cards or a playful choice between a few options. |
| Playful | [Cassette player](https://www.uxe.fyi/skills/cassette-player) | Short audio previews and interactive sound samples. |
| Playful | [Coin flip](https://www.uxe.fyi/skills/coin-flip) | Coin tosses, A/B pickers, 'who pays' games, decision helpers. |
| Playful | [3D dice roll](https://www.uxe.fyi/skills/dice-roll) | Randomisers, 'surprise me' buttons, games, picking a winner. |
| Playful | [Envelope open](https://www.uxe.fyi/skills/envelope-open) | Digital invites, gift reveals, 'you've got mail' moments. |
| Playful | [Watching eyes](https://www.uxe.fyi/skills/eyes-follow) | Login screens (eyes cover when typing a password), 404 pages, mascots. |
| Playful | [Firework burst](https://www.uxe.fyi/skills/firework-burst) | Big wins: first sale, goal reached, launch day, new year. |
| Playful | [Split-flap clock](https://www.uxe.fyi/skills/flip-clock) | Countdowns to a launch, live counters, retro dashboards, event pages. |
| Playful | [Gift unbox](https://www.uxe.fyi/skills/gift-open) | Rewards, referral bonuses, unlocking a feature, birthday surprises. |
| Playful | [Hello wave](https://www.uxe.fyi/skills/hand-wave) | Onboarding greetings, profile intros, empty inbox, chatbot hello. |
| Playful | [Heartbeat monitor](https://www.uxe.fyi/skills/heartbeat) | Health and fitness stats, 'live' system monitors, uptime pages with personality. |
| Playful | [Jelly press](https://www.uxe.fyi/skills/jelly-wobble) | Big friendly buttons in games, kids' apps, playful brands. |
| Playful | [Rocket launch](https://www.uxe.fyi/skills/rocket-launch) | Deploy, publish, launch and 'go live' buttons. |
| Playful | [Slot machine reels](https://www.uxe.fyi/skills/slot-reel) | Prize draws, randomised rewards, 'spin for a discount', game UIs. |
| Playful | [Text scramble](https://www.uxe.fyi/skills/text-scramble) | Revealing a new game seed or a playful room name. |
| Playful | [Ticket parallax](https://www.uxe.fyi/skills/ticket-parallax) | Event passes and collectible tickets. |
| Surfaces & navigation | [Spring bottom sheet](https://www.uxe.fyi/skills/bottom-sheet) | Mobile pickers, filters, quick actions, share sheets. |
| Surfaces & navigation | [Command palette](https://www.uxe.fyi/skills/command-palette) | Power-user navigation, actions search, docs search. |
| Surfaces & navigation | [Context menu from the pointer](https://www.uxe.fyi/skills/context-menu) | Canvas apps, file browsers, editors with right-click actions. |
| Surfaces & navigation | [Unfolding menu](https://www.uxe.fyi/skills/dropdown-menu) | Account menus, 'more' menus, action lists. |
| Surfaces & navigation | [Speed-dial FAB](https://www.uxe.fyi/skills/fab-dial) | Mobile create menus: new note, photo, voice memo. |
| Surfaces & navigation | [Condensing large-title header](https://www.uxe.fyi/skills/header-condense) | List and settings screens with a large page title: inboxes, feeds, settings, a document list. The compact title keeps people oriented once the big one is gone. |
| Surfaces & navigation | [Modal from its button](https://www.uxe.fyi/skills/modal-pop) | Dialogs opened from a specific control: edit, share, details. |
| Surfaces & navigation | [First-run nav hint](https://www.uxe.fyi/skills/nav-hint) | Pointing out a new tab or gesture after an update. |
| Surfaces & navigation | [Expanding search](https://www.uxe.fyi/skills/search-expand) | Headers and toolbars where search is secondary but should be one tap away. |
| Surfaces & navigation | [Segmented control with clean text inversion](https://www.uxe.fyi/skills/segmented-control) | View switchers (Day/Week/Month), billing period toggles, 2–4 options. |
| Surfaces & navigation | [Depth drawer](https://www.uxe.fyi/skills/side-drawer) | Carts, filters, navigation drawers, detail panels. |
| Surfaces & navigation | [Stretchy tab indicator](https://www.uxe.fyi/skills/tabs-indicator) | Tabs, filters, nav bars, any 'one of these is selected' row. |
| Surfaces & navigation | [Stacked toasts](https://www.uxe.fyi/skills/toast-stack) | Apps that can fire several notifications in a row. |
| Surfaces & navigation | [Gliding toolbar tooltip](https://www.uxe.fyi/skills/tooltip) | Icon toolbars, editor controls, compact nav rails. |
| Surfaces & navigation | [Card-to-detail morph](https://www.uxe.fyi/skills/view-transition) | List-to-detail navigation: products, photos, articles, contacts. |
| Ambient & attention | [Aurora backdrop](https://www.uxe.fyi/skills/aurora) | Hero backgrounds, login pages, AI product landing pages. |
| Ambient & attention | [Breathing halo](https://www.uxe.fyi/skills/breathing-halo) | Calm or meditative screens, focus timers, hero backdrops. |
| Ambient & attention | [Now-playing equalizer](https://www.uxe.fyi/skills/equalizer) | Audio players, 'now playing' rows, podcast and live-stream indicators. |
| Ambient & attention | [Fireflies](https://www.uxe.fyi/skills/floating-particles) | Night-themed heroes, calm/meditation screens, game menus. |
| Ambient & attention | [Iridescent foil](https://www.uxe.fyi/skills/foil-shimmer) | Collectible cards, membership passes and cover art. |
| Ambient & attention | [Glitch text](https://www.uxe.fyi/skills/glitch-text) | Game titles, 404 pages, cyberpunk-styled heroes. |
| Ambient & attention | [Orbiting gradient border](https://www.uxe.fyi/skills/gradient-border) | One featured element: the recommended plan, a 'new' card, an AI input box. |
| Ambient & attention | [3D tilt with glare](https://www.uxe.fyi/skills/hover-tilt) | Collectible cards, product shots, credit-card previews, portfolio covers. |
| Ambient & attention | [Live presence sonar](https://www.uxe.fyi/skills/live-sonar) | 'Live' badges, online presence, recording indicators. |
| Ambient & attention | [Seamless marquee](https://www.uxe.fyi/skills/marquee) | Logo walls, tickers, testimonial strips. |
| Ambient & attention | [Multiplayer cursors](https://www.uxe.fyi/skills/multiplayer-cursor) | Collaboration product heroes, 'invite your team' empty states, demo screens. |
| Ambient & attention | [Integration orbit](https://www.uxe.fyi/skills/orbit) | 'Works with everything' sections, integration pages, team/avatar showcases. |
| Ambient & attention | [Scroll cue](https://www.uxe.fyi/skills/scroll-hint) | Full-height hero sections where content continues below the fold. |
| Ambient & attention | [Reading progress bar](https://www.uxe.fyi/skills/scroll-progress) | Long articles, docs pages, changelogs. |
| Ambient & attention | [Shine sweep](https://www.uxe.fyi/skills/shine-sweep) | One upgrade or promo CTA per screen. |
| Ambient & attention | [Sparkle text](https://www.uxe.fyi/skills/sparkle-twinkle) | Highlighting 'new', 'pro', 'AI' or a reward amount. |
| Ambient & attention | [Spotlight grid borders](https://www.uxe.fyi/skills/spotlight) | Feature grids and bento layouts on dark marketing pages. |
| Ambient & attention | [Living wave divider](https://www.uxe.fyi/skills/wave-divider) | Section dividers on ocean, travel, audio and calm wellness brands. |
<!-- catalog:end -->

Every snippet:

- **Shipped first.** It comes from a real product and is credited to it.
- **Stays on the compositor.** It animates `transform` and `opacity`. Bars use `scaleX`, not `width`, and highlights move a pseudo-element, not `background-position`.
- **Respects reduced motion.** The movement goes, the meaning stays.
- **Is scoped.** Every class and keyframe is prefixed `ux-<id>`, so snippets never collide with your CSS or with each other.
- **Is small.** CSS + JS is under 6 KB, needs no dependencies, and any JS is an optional `mount(root)` that returns a cleanup function.

Springs are sampled into CSS `linear()` curves, so a sheet gets real spring physics with zero JavaScript.

## More plugins

| Plugin | What it gives your agent | Command and checker |
|---|---|---|
| `ui-states` | Rules for loading, empty, error, partial and refreshing states: when to show nothing, a skeleton or progress; empty states with a next step; errors that keep the user's work | `/ui-states:audit-states`, `scan-states.js` |
| `ui-optimistic` | When to update before the server answers, honest rollback, undo instead of "Are you sure?", truthful autosave; patterns for React 19, TanStack Query, SWR and plain JS | `scan-optimistic.js` |
| `ui-forms` | Labels, input types, autofill, mobile keyboards, validation on blur, errors that say how to fix it, focus on the first error, submit states | `/ui-forms:audit-forms`, `lint-forms.js` + lint hook |
| `ui-a11y` | Real controls, names for icon buttons, visible focus, focus management for dialogs, menus and routes, keyboard support, targets, live regions | `/ui-a11y:audit-a11y`, `lint-a11y.js` + lint hook |
| `ui-copy` | Interface copy: buttons that name results, errors and empty states with a next step, confirmations, consistent terms and casing | `/ui-copy:audit-copy`, `lint-copy.js` |
| `ui-haptics` | When haptics and sound earn their place, with the APIs for web, SwiftUI, UIKit, Android and React Native | — |
| `ui-feel` | One audit across everything: a headless-Chrome pass (focus visibility while tabbing, names, targets, overflow, CLS, blocking time, reduced motion) plus a code review per dimension, as one scorecard | `/ui-feel:feel-audit <url>`, `feel-check.js` |

Every checker is plain Node with no dependencies, and `scripts/test-checkers.mjs` runs each one on known-good and known-bad fixtures in CI.

## Use the tools without an agent

```bash
node plugins/ui-feel/skills/feel-audit/scripts/feel-check.js http://localhost:3000
node plugins/ui-a11y/skills/interaction-a11y/scripts/lint-a11y.js src/
node plugins/ui-forms/skills/forms/scripts/lint-forms.js src/
node plugins/ui-states/skills/states/scripts/scan-states.js src/
node plugins/ui-motion/skills/motion/scripts/search.mjs "undo after delete"
node plugins/ui-motion/skills/motion/scripts/lint-motion.mjs src/
node plugins/ui-motion/skills/motion-perf/scripts/measure-motion.mjs http://localhost:3000 --action click:'#open'
```

`measure-motion` needs Node 22+ and Chrome; there's nothing to install. Example output for a page that animates `height` and fades in its hero:

```
                 with motion   without   impact
CLS              0             0         +0
Content visible  1297 ms       52 ms     +1245 ms
Displaced (px)   79            0         79
Layouts / s      60.3          0         60.3
✗ Displacement   Animations push other content around: p moved 79px. Chrome often leaves this out of CLS, but users see it.
✗ Hidden content Above-the-fold content stays invisible 1245 ms longer because of entrance animations (h1.hero).
✗ Animation      div.banner "grow" animates height, which runs on the main thread (layout).
```

Pull requests measure the snippets they add or change with `node scripts/perf-catalog.mjs <ids>`; run it without ids to measure the whole catalog.

## Security and trust

Lint hooks only read the file that was just edited and print findings; checkers only read what you pass them; nothing sends data anywhere or installs dependencies. Browser checks keep Chrome's sandbox on and hide tokens in URLs. Details, and how to report a vulnerability, are in [SECURITY.md](SECURITY.md).

## Contributing

Requests and submissions are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md). New snippets are also curated regularly and arrive as pull requests that a human reviews before merging.

## License

[MIT](LICENSE) © Sidhanshu Monga. Use the snippets anywhere. Credit is appreciated but not required.

[Directory listings, screenshots, demo recordings and install verification](docs/distribution.md)
