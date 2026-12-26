export type SwipeAction = 'jump' | 'duck' | 'tap';

/**
 * Classifies a touch/pointer gesture delta into jump (swipe up), duck (swipe down),
 * or quick tap (jump). Returns null for ambiguous horizontal drags.
 */
export function classifySwipe(
  dx: number,
  dy: number,
  elapsedMs: number,
  swipeThreshold = 28
): SwipeAction | null {
  const absX = Math.abs(dx);
  const absY = Math.abs(dy);

  if (absY >= swipeThreshold && absY > absX * 1.15) {
    return dy < 0 ? 'jump' : 'duck';
  }
  if (absX < swipeThreshold && absY < swipeThreshold && elapsedMs < 320) {
    return 'tap';
  }
  return null;
}

export const PREF_REDUCED_SHAKE_KEY = 'canyon_dash_pref_reduced_shake';
export const PREF_TUTORIAL_DONE_KEY = 'canyon_dash_pref_tutorial_done';

export function loadBoolPref(key: string, fallback = false): boolean {
  if (typeof window === 'undefined') return fallback;
  try {
    const val = window.localStorage.getItem(key);
    if (val === 'true') return true;
    if (val === 'false') return false;
    return fallback;
  } catch {
    return fallback;
  }
}

export function saveBoolPref(key: string, value: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, value ? 'true' : 'false');
  } catch {
    // Ignore storage quota errors
  }
}
