// Tiny haptics helper. iOS Safari has no Vibration API, so this quietly does nothing there.
const haptics = {
  light: () => navigator.vibrate?.(10),
  medium: () => navigator.vibrate?.(20),
  success: () => navigator.vibrate?.([12, 40, 18]),
  error: () => navigator.vibrate?.([30, 50, 30]),
};

function mount(root) {
  const onDown = (e) => {
    const b = e.target.closest('[data-haptic]');
    if (b) haptics[b.dataset.haptic]?.();
  };
  root.addEventListener('pointerdown', onDown);
  return () => root.removeEventListener('pointerdown', onDown);
}
