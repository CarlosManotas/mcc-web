import { describe, expect, it } from 'vitest'
import { clockReducer, initClock, type ClockAction, type ClockState } from './clockReducer'

const run = (actions: ClockAction[], state: ClockState = initClock(60000, 0)) =>
  actions.reduce(clockReducer, state)

describe('clockReducer', () => {
  it('charges exactly the elapsed time, regardless of the ticks', () => {
    const ticks: ClockAction[] = Array.from({ length: 97 }, (_, i) => ({
      type: 'tick',
      now: 1000 + i * 103.7,
    }))
    const state = run([
      { type: 'play', now: 1000 },
      { type: 'switch', to: 'topOrLeft', now: 1000 },
      ...ticks,
      { type: 'tick', now: 11000 },
    ])
    expect(state.times.topOrLeft).toBe(50000)
    expect(state.times.bottomOrRight).toBe(60000)
  })

  it('dates a physical press at the crossing, not at the confirmation', () => {
    const state = run([
      { type: 'play', now: 0 },
      { type: 'switch', to: 'topOrLeft', now: 0 },
      { type: 'tick', now: 10030 },
      { type: 'switch', to: 'bottomOrRight', now: 10000, confirmedAt: 10040 },
    ])
    expect(state.times.topOrLeft).toBe(50000)
    expect(state.times.bottomOrRight).toBe(59960)
  })

  it('keeps the total time consistent over a long game with increments', () => {
    let state = run(
      [
        { type: 'play', now: 0 },
        { type: 'switch', to: 'topOrLeft', now: 0 },
      ],
      initClock(180000, 2000),
    )
    let now = 0
    for (let move = 0; move < 80; move++) {
      now += 1234.5
      state = clockReducer(state, { type: 'tick', now: now - 100 })
      state = clockReducer(state, {
        type: 'switch',
        to: move % 2 ? 'topOrLeft' : 'bottomOrRight',
        now,
        confirmedAt: now + 40,
      })
    }
    state = clockReducer(state, { type: 'tick', now })
    const total = state.times.topOrLeft + state.times.bottomOrRight
    expect(total).toBeCloseTo(2 * 180000 + 80 * 2000 - now, 6)
  })

  it('does not count the time while paused', () => {
    const state = run([
      { type: 'play', now: 0 },
      { type: 'switch', to: 'topOrLeft', now: 0 },
      { type: 'pause', now: 5000 },
      { type: 'play', now: 65000 },
      { type: 'tick', now: 66000 },
    ])
    expect(state.times.topOrLeft).toBe(54000)
  })

  it('flags at the exact deadline', () => {
    const state = run([
      { type: 'play', now: 0 },
      { type: 'switch', to: 'topOrLeft', now: 0 },
      { type: 'tick', now: 60080 },
    ])
    expect(state.status).toBe('over')
    expect(state.times.topOrLeft).toBe(0)
    expect(state.lastTick).toBe(60000)
  })

  it('accepts a press that crossed before the deadline but was confirmed after it', () => {
    const state = run([
      { type: 'play', now: 0 },
      { type: 'switch', to: 'topOrLeft', now: 0 },
      { type: 'tick', now: 60010 },
      { type: 'switch', to: 'bottomOrRight', now: 59990, confirmedAt: 60030 },
    ])
    expect(state.status).toBe('play')
    expect(state.times.topOrLeft).toBe(10)
    expect(state.times.bottomOrRight).toBe(59960)
  })

  it('rejects a press that crossed after the deadline', () => {
    const state = run([
      { type: 'play', now: 0 },
      { type: 'switch', to: 'topOrLeft', now: 0 },
      { type: 'tick', now: 60050 },
      { type: 'switch', to: 'bottomOrRight', now: 60010, confirmedAt: 60050 },
    ])
    expect(state.status).toBe('over')
    expect(state.active).toBe('topOrLeft')
  })
})
