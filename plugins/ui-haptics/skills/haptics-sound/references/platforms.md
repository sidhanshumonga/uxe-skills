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

Only Android browsers vibrate; iOS Safari ignores this, so the visual feedback must stand alone.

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
```

These respect the user's touch-feedback setting. Avoid raw `Vibrator.vibrate(ms)` for UI feedback.

## React Native / Expo

```ts
import * as Haptics from 'expo-haptics';

Haptics.selectionAsync();                                         // toggles, pickers
Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);           // pull-to-refresh threshold
Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
```

Wrap calls in one helper that checks an in-app setting and `AccessibilityInfo.isReduceMotionEnabled()` for decorative haptics.

## In-app setting

Store a single "Sounds" toggle (default off on the web, follow the platform elsewhere) and a "Haptics" toggle only if the platform doesn't already offer one. Read both in the helper, not at each call site.
