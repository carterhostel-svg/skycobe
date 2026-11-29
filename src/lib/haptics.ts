/**
 * Tiny haptics helper. Uses the Vibration API (Android Chrome / WebView, most Android browsers).
 * iOS Safari doesn't expose vibration to web pages, so it quietly does nothing there.
 */
export type HapticKind = 'light' | 'medium' | 'heavy' | 'success';

const PATTERNS: Record<HapticKind, number | number[]> = {
  light: 8,
  medium: 14,
  heavy: 22,
  success: [10, 40, 16],
};

export function haptic(kind: HapticKind = 'light'): void {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(PATTERNS[kind]);
    }
  } catch {
    /* haptics are optional */
  }
}
