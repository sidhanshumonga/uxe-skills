---
name: haptics-sound
description: Adds haptic and sound feedback that confirms actions without annoying people, covering when to use it, which pattern fits which event, platform APIs for web (Vibration API, Web Audio), iOS (SwiftUI sensoryFeedback, UIKit feedback generators), Android and React Native, and respecting mute, system settings and reduced motion. Use whenever a task mentions haptics, vibration, taptic, sound effects, UI sounds, "tactile" or "feel" on mobile, or adds feedback to toggles, pickers, pull-to-refresh, drag snapping or success and error states.
---

# Haptics and sound

Haptics and sound are the loudest feedback a UI has. Use them for moments that matter, mirror what's on screen, and never make them the only signal.

## 1. When they earn their place

| Event | Haptic | Sound |
|---|---|---|
| Toggle, checkbox, segmented control changes | Light / selection tick | No |
| Picker, slider or drag **crosses a detent or snaps** | Selection tick per step | No (or a very soft tick in pro tools) |
| Pull-to-refresh passes the threshold | Light impact, once | No |
| Long-press opens a menu | Medium impact | No |
| Success that ends a task (payment, sent, completed) | Success notification | Optional, short, once |
| Error the user must notice (payment declined, wrong PIN) | Error notification | Optional |
| Warning before a destructive step | Warning notification | No |
| Incoming message or call while in-app | Platform default | Platform default, respecting mute |
| Scrolling, hovering, typing, page loads, every button press | **None** | **None** |

Rules:

- **One per user action.** Never fire on scroll, on render, in loops or on every keystroke.
- **Match the visual.** The haptic lands on the same frame as the visual change (the toggle snaps, the check appears), not before the request returns unless the UI is optimistic.
- **Never the only signal.** Every haptic or sound has a visible equivalent; many people have them off and the web often can't play them.
- **Respect settings.** Follow the system's haptics/sound settings and the device mute switch; give an in-app toggle for sounds. Treat `prefers-reduced-motion` as a reason to drop decorative haptics too.
- **Sound is opt-in on the web.** Browsers block audio before a user gesture; never autoplay, keep sounds under ~200 ms, keep volume low, and default to off unless sound is core to the product (games, music, calls).

## 2. Platform reality

| Platform | Haptics | Notes |
|---|---|---|
| iOS native (SwiftUI / UIKit) | Rich: selection, impact (light → rigid), notification (success, warning, error), Core Haptics for custom | Best support; follows the system haptics setting automatically |
| Android native | `performHapticFeedback` constants, `VibrationEffect` predefined effects | Prefer the view constants: they respect the touch-feedback setting and need no `VIBRATE` permission. `TOGGLE_ON`, `SEGMENT_TICK` and friends need API 34, `CONFIRM`/`REJECT` API 30 |
| React Native / Expo | `expo-haptics` | iOS: selection, impact, notification map to the native generators. Android: use `performAndroidHapticsAsync` (expo-haptics 14.1+, SDK 53); the other three are simulated with the raw `Vibrator` |
| Web on Android (Chromium browsers) | `navigator.vibrate(ms)` | Short pulses only (10–20 ms for a tick); no intensity control; ignored until the user has interacted with the page |
| Web on iOS Safari | **No Vibration API** | Don't promise haptics in a PWA on iPhone; the visual must carry it |
| Desktop web | None (Firefox removed the API in 129) | Visual only |

## 3. Build it

Use the helper for the platform in `references/platforms.md`:

- web: a `haptic('selection' | 'success' | 'error')` helper that feature-detects `navigator.vibrate`, checks reduced motion and an app setting, and a tiny Web Audio click with no audio files
- SwiftUI `.sensoryFeedback`, UIKit feedback generators with `prepare()`
- Android Compose `LocalHapticFeedback` and View `performHapticFeedback`
- React Native / Expo `expo-haptics`

Wire it into the existing event handler that changes the UI, in the same tick as the state change. If the `ui-motion` plugin is installed, its `tap-haptic` snippet pairs a press animation with a web vibration.

## 4. Verify

- On a real device: each haptic fires once per action and lines up with the visual.
- Turn system haptics off (iOS: Settings → Sounds & Haptics → System Haptics; Android: touch feedback off in system settings): nothing fires, nothing breaks.
- iOS plays nothing in Low Power Mode or while the camera or dictation is active, so test with those off before calling a haptic broken.
- Mute switch on, or the in-app sound toggle off: no sound.
- Desktop and iPhone Safari: the feature still works and still reads clearly without haptics.
