import { describe, expect, it } from 'vitest'
import { eventTime, formatTime, nextTickDelay } from './clockTime'

describe('formatTime', () => {
  it('shows minutes and seconds, and tenths under a minute', () => {
    expect(formatTime(180000)).toBe('03:00')
    expect(formatTime(60000)).toBe('01:00')
    expect(formatTime(59999)).toBe('00:59.9')
    expect(formatTime(0)).toBe('00:00.0')
  })
})

describe('nextTickDelay', () => {
  it('waits until the displayed value changes', () => {
    expect(nextTickDelay(180000)).toBe(1)
    expect(nextTickDelay(179500)).toBe(501)
    expect(nextTickDelay(60400)).toBe(401)
    expect(nextTickDelay(5050)).toBe(51)
  })

  it('refreshes right away when the time is up', () => {
    expect(nextTickDelay(0)).toBe(0)
    expect(nextTickDelay(-5)).toBe(0)
  })
})

describe('eventTime', () => {
  it('uses the event timestamp, or now if it is unusable', () => {
    expect(eventTime({ timeStamp: 900 }, 1000)).toBe(900)
    expect(eventTime({ timeStamp: 0 }, 1000)).toBe(1000)
    // Epoch based timestamp (old browsers)
    expect(eventTime({ timeStamp: Date.now() }, 1000)).toBe(1000)
  })
})
