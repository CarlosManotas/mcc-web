import { useCallback, useEffect, useRef, useState } from 'react'
import { eventTime } from './clockTime'
import {
  CONFIRM_MS,
  confirmTilt,
  initTilt,
  rockerAngle,
  tiltCenter,
  updateTilt,
  type TiltSide,
} from './tiltDetector'

type OrientationEventWithPermission = typeof DeviceOrientationEvent & {
  requestPermission?: () => Promise<'granted' | 'denied'>
}

export type RockerPress = { side: TiltSide; at: number }

const screenAngle = () => {
  const angle =
    screen.orientation?.angle ?? (window as Window & { orientation?: number }).orientation ?? 0
  return (angle + 360) % 360
}

const isPortraitAngle = (angle: number) => angle % 180 === 0

/**
 * Detects which side of the physical clock (rocker) is pressed down, using
 * the browser motion sensors. Only active in landscape.
 */
export function useRocker(onPress: (press: RockerPress) => void) {
  const downSide = useRef<{ side: TiltSide; orientation: number } | null>(null)
  const logBuffer = useRef<object[]>([])
  const [debug, setDebug] = useState('')
  const [needsPermission, setNeedsPermission] = useState(
    () =>
      typeof DeviceOrientationEvent !== 'undefined' &&
      typeof (DeviceOrientationEvent as OrientationEventWithPermission).requestPermission ===
        'function',
  )

  // iOS only allows the sensors after a user gesture
  const requestPermission = useCallback(async () => {
    const event = DeviceOrientationEvent as OrientationEventWithPermission
    if (typeof event.requestPermission !== 'function') return
    try {
      const result = await event.requestPermission()
      if (result === 'granted') setNeedsPermission(false)
    } catch {
      // Denied or not triggered by a gesture; the user can try again
    }
  }, [])

  const record = useCallback((entry: object) => {
    if (import.meta.env.DEV) logBuffer.current.push({ t: Date.now(), ...entry })
  }, [])

  useEffect(() => {
    if (needsPermission) return
    let tilt = initTilt()
    let angle = screenAngle()
    let confirmation: number | undefined
    let debugAt = -Infinity

    const cancelConfirmation = () => {
      window.clearTimeout(confirmation)
      confirmation = undefined
    }

    const onOrientationChange = () => {
      const next = screenAngle()
      if (next === angle) return
      angle = next
      cancelConfirmation()
      tilt = initTilt()
      downSide.current = null
      if (import.meta.env.DEV) setDebug('')
    }

    const onVisibilityChange = () => {
      if (document.hidden) {
        cancelConfirmation()
        tilt = { ...tilt, candidate: null }
      }
    }

    const updateDebug = (beta: number) => {
      setDebug(
        `${beta.toFixed(1)}° · centro ${tiltCenter(tilt).toFixed(1)}° · abajo: ${tilt.side ?? '?'}`,
      )
    }

    const confirm = () => {
      confirmation = undefined
      onOrientationChange()
      const candidate = tilt.candidate
      if (!candidate || document.hidden) return
      const now = performance.now()
      tilt = confirmTilt(tilt, now)
      if (tilt.candidate) {
        // A timer can wake just before the deadline.
        confirmation = window.setTimeout(confirm, Math.ceil(candidate.at + CONFIRM_MS - now))
        return
      }

      downSide.current = { side: candidate.side, orientation: angle }
      if (import.meta.env.DEV) {
        record({
          type: 'press',
          side: candidate.side,
          crossedAt: candidate.at,
          delayMs: now - candidate.at,
        })
        updateDebug(candidate.angle)
      }
      onPress({ side: candidate.side, at: candidate.at })
    }

    const onDeviceOrientation = (e: DeviceOrientationEvent) => {
      onOrientationChange()
      if (isPortraitAngle(angle) || document.hidden) return

      const now = performance.now()
      const at = eventTime(e, now)
      const beta = rockerAngle(e.beta, angle)
      tilt = updateTilt(tilt, beta, at)
      // Lifted from the rocker: the down side is unknown again
      if (tilt.side === null) downSide.current = null
      if (!tilt.candidate) cancelConfirmation()
      else if (confirmation === undefined) {
        confirmation = window.setTimeout(
          confirm,
          Math.max(0, Math.ceil(tilt.candidate.at + CONFIRM_MS - now)),
        )
      }

      if (import.meta.env.DEV) {
        record({
          type: 'sample',
          at,
          o: angle,
          b: e.beta?.toFixed(2),
          c: e.gamma?.toFixed(2),
          center: tiltCenter(tilt).toFixed(2),
          s: tilt.side,
          candidate: tilt.candidate?.side,
        })
        if (now >= debugAt + 150 && Number.isFinite(beta)) {
          updateDebug(beta)
          debugAt = now
        }
      }
    }

    const flush = import.meta.env.DEV
      ? window.setInterval(() => {
          if (logBuffer.current.length === 0) return
          const body = logBuffer.current.map((entry) => JSON.stringify(entry)).join('\n')
          logBuffer.current = []
          fetch('/log', { method: 'POST', body }).catch(() => undefined)
        }, 1000)
      : undefined

    window.addEventListener('deviceorientation', onDeviceOrientation)
    screen.orientation?.addEventListener('change', onOrientationChange)
    window.addEventListener('orientationchange', onOrientationChange)
    document.addEventListener('visibilitychange', onVisibilityChange)
    return () => {
      cancelConfirmation()
      window.removeEventListener('deviceorientation', onDeviceOrientation)
      screen.orientation?.removeEventListener('change', onOrientationChange)
      window.removeEventListener('orientationchange', onOrientationChange)
      document.removeEventListener('visibilitychange', onVisibilityChange)
      window.clearInterval(flush)
    }
  }, [needsPermission, onPress, record])

  const getDownSide = () => {
    const confirmed = downSide.current
    return confirmed?.orientation === screenAngle() ? confirmed.side : null
  }

  return { debug, getDownSide, needsPermission, record, requestPermission }
}
