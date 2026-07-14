export function haptic(pattern: 'light' | 'medium' | 'heavy' | 'success' | 'error' | 'warning' = 'light') {
  if (typeof window === 'undefined') return
  if (!('vibrate' in navigator)) return
  const patterns: Record<string, number | Array<number>> = {
    light: 10,
    medium: 20,
    heavy: 40,
    success: [10, 30, 10],
    error: [40, 20, 40],
    warning: [20, 10, 20],
  }
  try { navigator.vibrate(patterns[pattern]) } catch {}
}
