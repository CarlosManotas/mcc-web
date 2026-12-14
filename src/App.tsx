import { useState } from 'react'
import Clock from './Clock'
import Settings from './Settings'
import { defaultTimeControl } from './timeControls'
import { useWakeLock } from './useWakeLock'

export default function App() {
  const [timeControl, setTimeControl] = useState(defaultTimeControl)
  const [showSettings, setShowSettings] = useState(false)
  useWakeLock()

  return (
    <>
      {/* Kept mounted so the game survives opening the settings */}
      <div style={{ display: showSettings ? 'none' : 'contents' }}>
        <Clock timeControl={timeControl} onOpenSettings={() => setShowSettings(true)} />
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
