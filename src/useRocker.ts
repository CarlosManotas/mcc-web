import { useCallback, useEffect, useState } from 'react'
import { initTilt, tiltCenter, updateTilt, type TiltSide } from './tiltDetector'

// Same sampling as the native app (the detector is tuned for it)
const SENSOR_INTERVAL_MS = 50

type OrientationEventWithPermission = typeof DeviceOrientationEvent & {
  requestPermission?: () => Promise<'granted' | 'denied'>
}

export type RockerPress = { side: TiltSide; at: number }

const screenAngle = (): number =>
  screen.orientation?.angle ??
  (window as unknown as { orientation?: number }).orientation ??
  0

export const isPortraitAngle = (angle: number) => angle % 180 === 0

/**
 * Detects which side of the physical clock (rocker) is pressed down, using
 * the browser motion sensors. Only active in landscape.
 */
export function useRocker() {
  const [press, setPress] = useState<RockerPress | null>(null)
  const [debug, setDebug] = useState('')
  const [needsPermission, setNeedsPermission] = useState(
    () =>
      typeof DeviceOrientationEvent !== 'undefined' &&
      typeof (DeviceOrientationEvent as OrientationEventWithPermission)
        .requestPermission === 'function',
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

  useEffect(() => {
    if (needsPermission) return undefined
    let tilt = initTilt()
    let angle = screenAngle()
    let lastSample = 0
    let logBuffer: unknown[] = []

    const onOrientationChange = () => {
      angle = screenAngle()
      // The angle sign flips with orientation, start detection again
      tilt = initTilt()
      if (isPortraitAngle(angle)) setPress(null)
    }

    const onDeviceOrientation = (e: DeviceOrientationEvent) => {
      const now = Date.now()
      if (now - lastSample < SENSOR_INTERVAL_MS) return
      lastSample = now
      // The physical clock is only used in landscape; portrait is touch only
      if (isPortraitAngle(angle) || e.beta === null) return

      const beta = angle === 90 ? e.beta : -e.beta
      const previousSide = tilt.side
      tilt = updateTilt(tilt, beta, now)
      if (tilt.side && tilt.side !== previousSide) {
        setPress({ side: tilt.side, at: tilt.changedAt ?? now })
      }
      if (import.meta.env.DEV) {
        logBuffer.push({
          t: now,
          o: angle,
          b: e.beta.toFixed(2),
          c: e.gamma?.toFixed(2),
          center: tiltCenter(tilt).toFixed(2),
          s: tilt.side,
        })
        setDebug(
          `${beta.toFixed(1)}° · centro ${tiltCenter(tilt).toFixed(1)}° · abajo: ${tilt.side ?? '?'}`,
        )
      }
    }

    const flush = import.meta.env.DEV
      ? window.setInterval(() => {
          if (logBuffer.length === 0) return
          const body = logBuffer.map((d) => JSON.stringify(d)).join('\n')
          logBuffer = []
          fetch('/log', { method: 'POST', body }).catch(() => undefined)
        }, 1000)
      : undefined

    window.addEventListener('deviceorientation', onDeviceOrientation)
    screen.orientation?.addEventListener('change', onOrientationChange)
    window.addEventListener('orientationchange', onOrientationChange)
    return () => {
      window.removeEventListener('deviceorientation', onDeviceOrientation)
      screen.orientation?.removeEventListener('change', onOrientationChange)
      window.removeEventListener('orientationchange', onOrientationChange)
      if (flush) window.clearInterval(flush)
    }
  }, [needsPermission])

  return { press, debug, needsPermission, requestPermission }
}
