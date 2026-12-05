import { useEffect, useReducer, useState } from 'react'
import { mdiCog, mdiPause, mdiPlay, mdiReload } from '@mdi/js'
import { clockReducer, initClock, type Side } from './clockReducer'
import Icon from './Icon'
import type { TimeControl } from './timeControls'
import type { RockerPress } from './useRocker'

// Time resolution in ms
const TICK_MS = 100

// Screen height (px) covered by the physical clock stand in landscape
const PHYSICAL_CLOCK_INSET = 75

type Props = {
  timeControl: TimeControl
  press: RockerPress | null
  debug: string
  needsPermission: boolean
  requestPermission: () => Promise<void>
  onOpenSettings: () => void
}

const formatTime = (time: number) => {
  const size = time < 60000 ? 7 : 5
  return new Date(time).toISOString().substring(14, 14 + size)
}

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

export default function Clock({
  timeControl,
  press,
  debug,
  needsPermission,
  requestPermission,
  onOpenSettings,
}: Props) {
  const { timeLeft, increment } = timeControl
  const [state, dispatch] = useReducer(clockReducer, initClock(timeLeft, increment))
  const portrait = usePortrait()

  useEffect(() => {
    dispatch({ type: 'reset', timeLeft, increment })
  }, [timeLeft, increment])

  useEffect(() => {
    if (state.status !== 'play' || !state.active) return undefined
    const id = window.setInterval(() => dispatch({ type: 'tick', now: Date.now() }), TICK_MS)
    return () => window.clearInterval(id)
  }, [state.status, state.active])

  useEffect(() => {
    if (!press) return
    // Like a real chess clock: pressing your side down starts the opponent's clock
    const to: Side = press.side === 'left' ? 'bottomOrRight' : 'topOrLeft'
    dispatch({ type: 'switch', to, now: press.at })
  }, [press, state.status])

  // Touch: tapping your side stops your clock and starts the opponent's
  const pressSide = (side: Side) => {
    if (state.status === 'pause' || state.status === 'over') return
    const now = Date.now()
    if (state.status === 'idle') dispatch({ type: 'play', now })
    dispatch({ type: 'switch', to: side === 'topOrLeft' ? 'bottomOrRight' : 'topOrLeft', now })
  }

  const play = () => {
    if (needsPermission) requestPermission()
    dispatch({ type: 'play', now: Date.now() })
  }

  // In landscape the phone sits in the physical clock, which covers the bottom
  const bottomInset = portrait ? 0 : PHYSICAL_CLOCK_INSET

  const renderSide = (side: Side) => {
    const running = state.active === side
    const background =
      state.times[side] === 0 ? 'red' : running ? 'darkorange' : '#c0c0c0'
    return (
      <div
        className="side"
        style={{ background }}
        onPointerDown={() => pressSide(side)}
      >
        <div
          className={`side-content${portrait && side === 'topOrLeft' ? ' flipped' : ''}`}
          style={{ paddingBottom: bottomInset }}
        >
          <span className="time" style={{ color: running ? '#c0c0c0' : '#000' }}>
            {formatTime(state.times[side])}
          </span>
          <span className="steps">{state.steps[side]}</span>
        </div>
      </div>
    )
  }

  return (
    <div className={`clock${portrait ? ' portrait' : ''}`}>
      {renderSide('topOrLeft')}
      <div
        className="controls"
        style={portrait ? undefined : { paddingBottom: bottomInset + 20 }}
      >
        <button aria-label="Reiniciar" onClick={() => dispatch({ type: 'reset', timeLeft, increment })}>
          <Icon path={mdiReload} />
        </button>
        {state.status !== 'play' ? (
          <button aria-label="Jugar" onClick={play}>
            <Icon path={mdiPlay} />
          </button>
        ) : (
          <button aria-label="Pausa" onClick={() => dispatch({ type: 'pause', now: Date.now() })}>
            <Icon path={mdiPause} />
          </button>
        )}
        <button aria-label="Ajustes" onClick={onOpenSettings}>
          <Icon path={mdiCog} />
        </button>
      </div>
      {renderSide('bottomOrRight')}
      {needsPermission && !portrait && (
        <div className="notice">Pulsa ▶ para activar el sensor del reloj físico</div>
      )}
      {import.meta.env.DEV && !portrait && debug && <div className="debug">{debug}</div>}
    </div>
  )
}
