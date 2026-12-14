// Below this the tenths of a second are shown
const TENTHS_BELOW = 60000

export const formatTime = (time: number) => {
  const size = time < TENTHS_BELOW ? 7 : 5
  return new Date(Math.max(0, time)).toISOString().substring(14, 14 + size)
}

/**
 * Ms until the displayed time changes (or the flag falls), so the screen is
 * refreshed exactly when needed instead of on a fixed interval.
 */
export function nextTickDelay(remaining: number): number {
  if (remaining <= 0) return 0
  const unit = remaining < TENTHS_BELOW ? 100 : 1000
  // +1: the display changes just after crossing the boundary
  return Math.floor(remaining % unit) + 1
}

/**
 * When the event really happened, in the performance.now() timebase.
 * Falls back to `now` if the browser gives an unusable timestamp.
 */
export function eventTime(e: { timeStamp: number }, now = performance.now()): number {
  return e.timeStamp > 0 && e.timeStamp <= now ? e.timeStamp : now
}
