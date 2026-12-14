import { useCallback, useEffect, useReducer, useState } from 'react'
import { mdiCog, mdiPause, mdiPlay, mdiReload } from '@mdi/js'
import { clockReducer, initClock, type Side } from './clockReducer'
import { eventTime, formatTime, nextTickDelay } from './clockTime'
import Icon from './Icon'
import type { TimeControl } from './timeControls'
import { useRocker, type RockerPress } from './useRocker'
import type { TiltSide } from './tiltDetector'

type Props = {
  timeControl: TimeControl
  onOpenSettings: () => void
}

// Pressing your side of the rocker starts the opponent's clock.
const opponentOf = (side: TiltSide): Side => (side === 'left' ? 'bottomOrRight' : 'topOrLeft')

function usePortrait() {
  const query = '(orientation: portrait)'
  const [portrait, setPortrait] = useState(() => window.matchMedia(query).matches)
  useEffect(() => {
    const media = window.matchMedia(query)
    const onChange = () => setPortrait(media.matches)
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [])
  return portrait
}

export default function Clock({ timeControl, onOpenSettings }: Props) {
  const { timeLeft, increment } = timeControl
  const [state, dispatch] = useReducer(clockReducer, initClock(timeLeft, increment))
  const onRockerPress = useCallback(({ side, at }: RockerPress) => {
    dispatch({ type: 'switch', to: opponentOf(side), now: at, confirmedAt: performance.now() })
  }, [])
  const { debug, getDownSide, needsPermission, record, requestPermission } =
    useRocker(onRockerPress)
  const portrait = usePortrait()

  useEffect(() => {
    dispatch({ type: 'reset', timeLeft, increment })
  }, [timeLeft, increment])

  // The time is always computed from the clock; ticks only refresh the screen
  const running = state.status === 'play' && state.active !== null && state.lastTick !== null
  const activeTime = state.active ? state.times[state.active] : 0
  useEffect(() => {
    if (!running || state.lastTick === null) return undefined
    const tick = () => dispatch({ type: 'tick', now: performance.now() })
    const remaining = activeTime - (performance.now() - state.lastTick)
    const id = window.setTimeout(tick, nextTickDelay(remaining))
    // Timers are throttled in the background: refresh as soon as it's visible
    const onVisible = () => {
      if (!document.hidden) tick()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      window.clearTimeout(id)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [running, activeTime, state.lastTick])

  useEffect(() => {
    if (import.meta.env.DEV) {
      record({ type: 'clock', status: state.status, active: state.active, turnAt: state.minAt })
    }
  }, [record, state.status, state.active, state.minAt])

  // Touch: tapping your side stops your clock and starts the opponent's
  const pressSide = (side: Side, now: number) => {
    if (state.status === 'pause' || state.status === 'over') return
    if (state.status === 'idle') dispatch({ type: 'play', now })
    dispatch({ type: 'switch', to: side === 'topOrLeft' ? 'bottomOrRight' : 'topOrLeft', now })
  }

  const play = (now: number) => {
    if (needsPermission) requestPermission()
    dispatch({ type: 'play', now })
    const downSide = getDownSide()
    if (downSide) dispatch({ type: 'switch', to: opponentOf(downSide), now })
  }

  const renderSide = (side: Side) => {
    const turn = state.times[side] === 0 ? 'expired' : state.active === side ? 'active' : 'waiting'
    return (
      <div className="side" data-turn={turn} onPointerDown={(e) => pressSide(side, eventTime(e))}>
        <div className={`side-content${portrait && side === 'topOrLeft' ? ' flipped' : ''}`}>
          <span className="time">{formatTime(state.times[side])}</span>
          <span className="steps">{state.steps[side]}</span>
        </div>
      </div>
    )
  }

  return (
    <div className={`clock${portrait ? ' portrait' : ''}`}>
      {renderSide('topOrLeft')}
      <div className="controls">
        <div className="controls-segments" role="group" aria-label="Controles del reloj">
          <button
            className="control"
            aria-label="Reiniciar"
            onClick={() => dispatch({ type: 'reset', timeLeft, increment })}
          >
            <Icon path={mdiReload} size={24} />
          </button>
          {state.status !== 'play' ? (
            <button
              className="control control-primary"
              aria-label="Jugar"
              onClick={(e) => play(eventTime(e))}
            >
              <Icon path={mdiPlay} size={30} />
            </button>
          ) : (
            <button
              className="control control-primary"
              aria-label="Pausa"
              onClick={(e) => dispatch({ type: 'pause', now: eventTime(e) })}
            >
              <Icon path={mdiPause} size={30} />
            </button>
          )}
          <button className="control" aria-label="Ajustes" onClick={onOpenSettings}>
            <Icon path={mdiCog} size={24} />
          </button>
        </div>
      </div>
      {renderSide('bottomOrRight')}
      {needsPermission && !portrait && state.status !== 'play' && (
        <div className="notice">Pulsa ▶ para activar el sensor del reloj físico</div>
      )}
      {import.meta.env.DEV && !portrait && debug && <div className="debug">{debug}</div>}
    </div>
  )
}
