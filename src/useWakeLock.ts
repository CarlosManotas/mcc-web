import { useEffect } from 'react'

// Keeps the screen on while the page is visible (Screen Wake Lock API)
export function useWakeLock() {
  useEffect(() => {
    let lock: WakeLockSentinel | null = null
    const request = async () => {
      if (!('wakeLock' in navigator) || document.visibilityState !== 'visible') {
        return
      }
      try {
        lock = await navigator.wakeLock.request('screen')
      } catch {
        // Not allowed (e.g. low battery mode); the clock still works
      }
    }
    request()
    // The lock is released when the page is hidden, so take it again
    document.addEventListener('visibilitychange', request)
    return () => {
      document.removeEventListener('visibilitychange', request)
      lock?.release().catch(() => undefined)
    }
  }, [])
}
