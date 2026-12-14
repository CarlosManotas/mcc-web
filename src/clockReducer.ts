export type Side = 'topOrLeft' | 'bottomOrRight'
export type GameStatus = 'idle' | 'play' | 'pause' | 'over'

export type ClockState = {
  times: Record<Side, number>
  steps: Record<Side, number>
  // Single source of truth: only one side can ever be running
  active: Side | null
  status: GameStatus
  increment: number
  lastTick: number | null
  // Last play or switch; later changes can't be dated before it
  minAt: number | null
}

export type ClockAction =
  | { type: 'reset'; timeLeft: number; increment: number }
  | { type: 'play'; now: number }
  | { type: 'pause'; now: number }
  | { type: 'tick'; now: number }
  | { type: 'switch'; to: Side; now: number; confirmedAt?: number }

export const initClock = (timeLeft: number, increment: number): ClockState => ({
  times: { topOrLeft: timeLeft, bottomOrRight: timeLeft },
  steps: { topOrLeft: 0, bottomOrRight: 0 },
  active: null,
  status: 'idle',
  increment,
  lastTick: null,
  minAt: null,
})

// Discounts the real elapsed time from the running side
const consume = (state: ClockState, now: number): ClockState => {
  if (state.status !== 'play' || !state.active || state.lastTick === null) {
    return state
  }
  const deadline = state.lastTick + state.times[state.active]
  const remaining = Math.max(0, deadline - now)
  return {
    ...state,
    times: { ...state.times, [state.active]: remaining },
    status: remaining === 0 ? 'over' : state.status,
    lastTick: Math.min(now, deadline),
  }
}

export function clockReducer(state: ClockState, action: ClockAction): ClockState {
  switch (action.type) {
    case 'reset':
      return initClock(action.timeLeft, action.increment)
    case 'play':
      if (state.status === 'play' || state.status === 'over') return state
      return {
        ...state,
        status: 'play',
        lastTick: action.now,
        minAt: action.now,
      }
    case 'pause': {
      if (state.status !== 'play') return state
      const next = consume(state, action.now)
      return next.status === 'over' ? next : { ...next, status: 'pause', lastTick: null }
    }
    case 'tick':
      return consume(state, action.now)
    case 'switch': {
      if (state.active === action.to) return state
      const now = Math.max(action.now, state.minAt ?? action.now)
      // The timeout can be painted while a physical press is being confirmed.
      // Accept it if the threshold was crossed before the exact deadline.
      const crossedBeforeTimeout =
        action.confirmedAt !== undefined &&
        state.status === 'over' &&
        state.lastTick !== null &&
        now === action.now &&
        now < state.lastTick
      if (state.status !== 'play' && !crossedBeforeTimeout) return state
      const next = consume(crossedBeforeTimeout ? { ...state, status: 'play' } : state, now)
      if (next.status === 'over') return next
      const times = { ...next.times }
      // Fischer increment for the player who just finished the move
      if (next.active) times[next.active] += next.increment
      const switched: ClockState = {
        ...next,
        times,
        steps: { ...next.steps, [action.to]: next.steps[action.to] + 1 },
        active: action.to,
        lastTick: now,
        minAt: now,
      }
      return action.confirmedAt === undefined ? switched : consume(switched, action.confirmedAt)
    }
    default:
      return state
  }
}
