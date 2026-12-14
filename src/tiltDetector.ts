// Side of the rocker that is pressed down
export type TiltSide = 'left' | 'right'

type Candidate = {
  side: TiltSide
  at: number
  angle: number
}

export type TiltState = {
  rest: Record<TiltSide, number | null>
  side: TiltSide | null
  candidate: Candidate | null
  // Since when the readings are out of range (phone lifted from the rocker)
  outSince: number | null
}

export const CONFIRM_MS = 40
const HYSTERESIS = 1
// Larger angles mean the phone is not on the rocker (e.g. in the hand)
const MAX_ANGLE = 10
// Center assumed while only one rest position is known
const HALF_SPAN = 2
// Weight of each settled reading when tracking the rest position
const REST_SMOOTHING = 0.05
// Out of range for this long means the phone was lifted: learn again
const LIFT_MS = 1000

export const initTilt = (): TiltState => ({
  rest: { left: null, right: null },
  side: null,
  candidate: null,
  outSince: null,
})

/**
 * Tilt (degrees) of the screen's horizontal axis, positive when the right
 * side is down. Uses only sin(beta), so it stays continuous when the browser
 * flips beta to ±180° (phone standing upright, leaning slightly forward).
 */
export function rockerAngle(beta: number | null, screenAngle: number): number {
  if (beta === null || !Number.isFinite(beta)) return NaN
  const tilt = (Math.asin(Math.sin((beta * Math.PI) / 180)) * 180) / Math.PI
  return screenAngle === 90 ? tilt : -tilt
}

export const tiltCenter = ({ rest }: TiltState): number => {
  if (rest.left !== null && rest.right !== null) return (rest.left + rest.right) / 2
  if (rest.left !== null) return rest.left + HALF_SPAN
  if (rest.right !== null) return rest.right - HALF_SPAN
  return 0
}

export function updateTilt(state: TiltState, angle: number, now: number): TiltState {
  if (!Number.isFinite(angle) || Math.abs(angle) > MAX_ANGLE) {
    const outSince = state.outSince ?? now
    if (now - outSince >= LIFT_MS) return { ...initTilt(), outSince }
    return { ...state, candidate: null, outSince }
  }

  const delta = angle - tiltCenter(state)
  let side: TiltSide | null = null
  if (delta < -HYSTERESIS) side = 'left'
  if (delta > HYSTERESIS) side = 'right'

  if (side === null || side === state.side) {
    // Track the settled position, so the center follows small shifts
    const previous = side ? state.rest[side] : null
    const rest =
      side && previous !== null
        ? { ...state.rest, [side]: previous + REST_SMOOTHING * (angle - previous) }
        : state.rest
    return { ...state, rest, candidate: null, outSince: null }
  }

  // Keep the crossing time through later readings on the same side.
  const at = state.candidate?.side === side ? state.candidate.at : now
  return { ...state, candidate: { side, at, angle }, outSince: null }
}

export function confirmTilt(state: TiltState, now: number): TiltState {
  const { candidate } = state
  if (!candidate || now - candidate.at < CONFIRM_MS) return state

  const { side, angle } = candidate
  return {
    ...state,
    rest: { ...state.rest, [side]: state.rest[side] ?? angle },
    side,
    candidate: null,
  }
}
