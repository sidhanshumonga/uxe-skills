# Haptics and sound by platform

## Web

```ts
type Haptic = 'selection' | 'light' | 'medium' | 'success' | 'warning' | 'error';
const PATTERNS: Record<Haptic, number | number[]> = {
  selection: 8, light: 12, medium: 20,
  success: [12, 60, 18], warning: [20, 80, 20], error: [30, 60, 30, 60, 30],
};

export function haptic(kind: Haptic, enabled = true) {
  if (!enabled || typeof navigator === 'undefined' || !('vibrate' in navigator)) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches && kind !== 'error') return;
  navigator.vibrate(PATTERNS[kind]);
}
```

Only Chromium browsers on Android vibrate. Safari (macOS and iOS) has never shipped the Vibration API and Firefox removed it on desktop in 129, so the visual feedback must stand alone. The call also needs sticky user activation: before the user has interacted with the page it does nothing, so never fire a haptic on load.

### A click with no audio file (Web Audio)

```ts
let ctx: AudioContext | null = null;
export function tick(volume = 0.04) {
  ctx ??= new AudioContext();               // create lazily, inside a user gesture
  const t = ctx.currentTime;
  const osc = ctx.createOscillator(), gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(1800, t);
  osc.frequency.exponentialRampToValueAtTime(600, t + 0.03);
  gain.gain.setValueAtTime(volume, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t); osc.stop(t + 0.06);
}
```

Call it only when the user has turned sounds on. A success chime is two of these a fifth apart (for example 880 Hz then 1320 Hz, 80 ms apart).

## SwiftUI (iOS 17+)

```swift
@State private var isOn = false
@State private var saved = 0

Toggle("Notifications", isOn: $isOn)
  .sensoryFeedback(.selection, trigger: isOn)

Button("Save") { save(); saved += 1 }
  .sensoryFeedback(.success, trigger: saved)

Picker("Size", selection: $size) { … }
  .sensoryFeedback(.selection, trigger: size)
```

Other feedback: `.impact(weight: .light / .medium / .heavy)`, `.impact(flexibility: .soft / .rigid)`, `.warning`, `.error`, `.increase`, `.decrease`, `.alignment` (snapping), `.levelChange`. Use the conditional form to fire only on some changes: `.sensoryFeedback(.success, trigger: status) { _, new in new == .done }`.

## UIKit

```swift
let selection = UISelectionFeedbackGenerator()
selection.prepare()                // call shortly before, e.g. on touch down
selection.selectionChanged()

let notify = UINotificationFeedbackGenerator()
notify.notificationOccurred(.success)   // .warning, .error

let impact = UIImpactFeedbackGenerator(style: .light)
impact.impactOccurred()
```

## Android (Compose)

```kotlin
val haptics = LocalHapticFeedback.current
Switch(checked = on, onCheckedChange = {
  on = it
  haptics.performHapticFeedback(if (it) HapticFeedbackType.ToggleOn else HapticFeedbackType.ToggleOff)
})
// Long press: HapticFeedbackType.LongPress · Snapping: HapticFeedbackType.SegmentTick
```

`ToggleOn`, `ToggleOff`, `SegmentTick`, `Confirm` and `Reject` need Compose UI 1.8 or later; older versions only have `LongPress` and `TextHandleMove`.

## Android (Views)

```kotlin
view.performHapticFeedback(HapticFeedbackConstants.CONFIRM)   // success, API 30+
view.performHapticFeedback(HapticFeedbackConstants.REJECT)    // error, API 30+
view.performHapticFeedback(HapticFeedbackConstants.CLOCK_TICK) // detents
view.performHapticFeedback(HapticFeedbackConstants.LONG_PRESS)

if (Build.VERSION.SDK_INT >= 34) {
  view.performHapticFeedback(if (on) HapticFeedbackConstants.TOGGLE_ON else HapticFeedbackConstants.TOGGLE_OFF)
  view.performHapticFeedback(HapticFeedbackConstants.SEGMENT_TICK)               // list items, slider steps
  view.performHapticFeedback(HapticFeedbackConstants.GESTURE_THRESHOLD_ACTIVATE) // pull-to-refresh passes the threshold
}
```

These respect the user's touch-feedback setting and need no `VIBRATE` permission. Avoid raw `Vibrator.vibrate(ms)` or `createWaveform` for UI feedback: Android's guidance calls them too loud for regular feedback. The API 34 constants don't exist on older devices; androidx `HapticFeedbackConstantsCompat` documents the fallbacks (`TOGGLE_ON`, `SEGMENT_TICK` and `GESTURE_THRESHOLD_ACTIVATE` → `CONTEXT_CLICK`; `TOGGLE_OFF` → `CLOCK_TICK`; `CONFIRM` → `VIRTUAL_KEY` and `REJECT` → `LONG_PRESS` below API 30).

## React Native / Expo

On Android, `selectionAsync`, `impactAsync` and `notificationAsync` are simulated with the raw `Vibrator`, which Android's guidance discourages for UI feedback (often too loud) and which needs the `VIBRATE` permission. Use `performAndroidHapticsAsync` there (expo-haptics 14.1+, Expo SDK 53+); it calls `performHapticFeedback` but **rejects** when a constant is newer than the device, so pick by API level:

```ts
import { AccessibilityInfo, Platform } from 'react-native';
import * as Haptics from 'expo-haptics';

type Haptic = 'selection' | 'toggleOn' | 'toggleOff' | 'impact' | 'success' | 'error';
const A = Haptics.AndroidHaptics;
const api = Platform.OS === 'android' ? Number(Platform.Version) : 0;

// Same fallbacks as androidx HapticFeedbackConstantsCompat.
const ANDROID: Record<Haptic, Haptics.AndroidHaptics> = {
  selection: api >= 34 ? A.Segment_Tick : A.Context_Click,
  toggleOn:  api >= 34 ? A.Toggle_On    : A.Context_Click,
  toggleOff: api >= 34 ? A.Toggle_Off   : A.Clock_Tick,
  impact:    A.Long_Press,
  success:   api >= 30 ? A.Confirm      : A.Virtual_Key,
  error:     api >= 30 ? A.Reject       : A.Long_Press,
};

let reduceMotion = false;
AccessibilityInfo.isReduceMotionEnabled().then((v) => { reduceMotion = v; });
AccessibilityInfo.addEventListener('reduceMotionChanged', (v) => { reduceMotion = v; });

export function haptic(kind: Haptic, enabled = true) {
  if (!enabled || (reduceMotion && kind !== 'error')) return;
  const run =
    Platform.OS === 'android' ? Haptics.performAndroidHapticsAsync(ANDROID[kind])
    : kind === 'success' ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
    : kind === 'error' ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error)
    : kind === 'impact' ? Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)
    : Haptics.selectionAsync();
  run.catch(() => {}); // a missed haptic is never worth an unhandled rejection
}
```

Call `haptic()` from the handler that changes the UI, never directly from `expo-haptics` at call sites. On expo-haptics older than 14.1, keep the iOS branch and consider skipping Android haptics rather than using the `Vibrator` versions.

## In-app setting

Store a single "Sounds" toggle (default off on the web, follow the platform elsewhere) and a "Haptics" toggle only if the platform doesn't already offer one. Read both in the helper, not at each call site.
