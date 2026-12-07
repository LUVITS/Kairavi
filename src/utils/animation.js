/**
 * Animation & View Transition Helpers
 */

export function transitionView(updateFn) {
  if (
    typeof document !== 'undefined' &&
    typeof document.startViewTransition === 'function' &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    return document.startViewTransition(() => {
      updateFn();
    });
  }
  updateFn();
  return null;
}

export function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

export function randomRange(min, max) {
  return min + Math.random() * (max - min);
}
