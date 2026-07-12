import { useGameStore } from '../state/useGameStore'

export function PauseScreen() {
  const setPaused = useGameStore((s) => s.setPaused)
  const setScreen = useGameStore((s) => s.setScreen)

  return (
    <div className="overlay pause-screen">
      <p className="eyebrow">Paused</p>
      <h1>Drift State</h1>

      <div className="actions">
        <button type="button" className="btn-primary" onClick={() => setPaused(false)}>
          Resume
        </button>
        <button
          type="button"
          className="btn-ghost"
          onClick={() => {
            setPaused(false)
            setScreen('start')
          }}
        >
          Quit to menu
        </button>
      </div>

      <p className="controls-hint">
        Press <kbd>Esc</kbd> to resume
      </p>
    </div>
  )
}
