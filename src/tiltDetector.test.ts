import { describe, expect, it } from 'vitest'
import {
  CONFIRM_MS,
  confirmTilt,
  initTilt,
  rockerAngle,
  updateTilt,
  type TiltSide,
  type TiltState,
} from './tiltDetector'

const SAMPLE_MS = 16

type Press = { side: TiltSide; at: number }

// Feeds readings like the sensor does, confirming on every sample (as the timer would)
function feed(angles: number[], state: TiltState = initTilt(), start = 0) {
  const presses: Press[] = []
  let t = start
  for (const angle of angles) {
    state = updateTilt(state, angle, t)
    const candidate = state.candidate
    state = confirmTilt(state, t)
    if (candidate && !state.candidate) presses.push({ side: candidate.side, at: candidate.at })
    t += SAMPLE_MS
  }
  return { state, presses, end: t }
}

const hold = (angle: number, ms: number) =>
  Array.from({ length: Math.round(ms / SAMPLE_MS) }, () => angle)
// A press: a short movement through the center and then rest on the other side
const move = (from: number, to: number, steps = 4) =>
  Array.from({ length: steps }, (_, i) => from + ((to - from) * (i + 1)) / steps)

function game(left: number, right: number, moves: number) {
  let angles = hold(left, 500)
  for (let i = 0; i < moves; i++) {
    const [from, to] = i % 2 === 0 ? [left, right] : [right, left]
    angles = angles.concat(move(from, to), hold(to, 700))
  }
  return angles
}

describe('rockerAngle', () => {
  it('uses beta directly when the phone leans back', () => {
    expect(rockerAngle(3, 90)).toBeCloseTo(3)
    expect(rockerAngle(3, 270)).toBeCloseTo(-3)
  })

  it('stays continuous when beta flips to ±180° (phone leaning forward)', () => {
    expect(rockerAngle(177, 90)).toBeCloseTo(3)
    expect(rockerAngle(-177, 90)).toBeCloseTo(-3)
    expect(rockerAngle(-177, 270)).toBeCloseTo(3)
  })

  it('has no angle without a reading', () => {
    expect(rockerAngle(null, 90)).toBeNaN()
  })
})

describe('tiltDetector', () => {
  it('detects every press, dated when the center is crossed', () => {
    const { presses } = feed(game(-3, 3, 20))
    // The first one is the initial rest position
    expect(presses.map((p) => p.side)).toEqual([
      'left',
      ...Array.from({ length: 20 }, (_, i) => (i % 2 ? 'left' : 'right')),
    ])
    // Move i starts after the initial rest and i (move + rest) blocks; the
    // third reading of the move (±1.5°) is the first one past the threshold
    const first = hold(0, 500).length
    const block = 4 + hold(0, 700).length
    presses
      .slice(1)
      .forEach((press, i) => expect(press.at).toBe((first + i * block + 2) * SAMPLE_MS))
  })

  it('detects every press while beta flips between 0° and 180°', () => {
    // Upright phone wobbling around vertical: each reading may come in either form
    const betas = game(-3, 3, 20).map((tilt, i) => (i % 2 ? tilt : (tilt >= 0 ? 180 : -180) - tilt))
    const { presses } = feed(betas.map((beta) => rockerAngle(beta, 90)))
    expect(presses).toHaveLength(21)
  })

  it('detects every press on a tilted table once both sides are learned', () => {
    // Both rest positions on the same side of 0
    const { presses } = feed(game(2, 8, 20))
    const expected = Array.from({ length: 20 }, (_, i) => (i % 2 ? 'left' : 'right'))
    expect(presses.map((p) => p.side).slice(-18)).toEqual(expected.slice(-18))
  })

  it('confirms each press once despite noise around the rest position', () => {
    let seed = 1
    const noise = () => ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5) * 0.8
    const { presses } = feed(game(-3, 3, 30).map((a) => a + noise()))
    expect(presses).toHaveLength(31)
  })

  it('ignores spikes shorter than the confirmation time', () => {
    const spike = Math.floor(CONFIRM_MS / SAMPLE_MS)
    const { presses } = feed([...hold(-3, 300), ...hold(3, spike * SAMPLE_MS), ...hold(-3, 300)])
    expect(presses.map((p) => p.side)).toEqual(['left'])
  })

  it('keeps what it learned through a brief out of range reading', () => {
    const { state } = feed([...game(-3, 3, 2), ...hold(30, 200)])
    expect(state.side).toBe('left')
    expect(state.rest.right).not.toBeNull()
  })

  it('learns again after the phone is lifted', () => {
    const { state } = feed([...game(-3, 3, 2), ...hold(30, 1200)])
    expect(state.side).toBeNull()
    expect(state.rest).toEqual({ left: null, right: null })
  })
})
