import { useState } from 'react'
import Clock from './Clock'
import Settings from './Settings'
import { defaultTimeControl } from './timeControls'
import { useRocker } from './useRocker'
import { useWakeLock } from './useWakeLock'

export default function App() {
  const [timeControl, setTimeControl] = useState(defaultTimeControl)
  const [showSettings, setShowSettings] = useState(false)
  const rocker = useRocker()
  useWakeLock()

  return (
    <>
      {/* Kept mounted so the game survives opening the settings */}
      <div style={{ display: showSettings ? 'none' : 'contents' }}>
        <Clock
          timeControl={timeControl}
          {...rocker}
          onOpenSettings={() => setShowSettings(true)}
        />
      </div>
      {showSettings && (
        <Settings
          selected={timeControl}
          onSelect={setTimeControl}
          onBack={() => setShowSettings(false)}
        />
      )}
    </>
  )
}
