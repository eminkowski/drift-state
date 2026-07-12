import { RUN_DURATION_SEC } from '../game/constants'
import { COPY } from '../data/copy'
import { unlockAudio } from '../game/audio'
import { useGameStore } from '../state/useGameStore'

export function StartScreen() {
  const setScreen = useGameStore((s) => s.setScreen)
  const highScore = useGameStore((s) => s.highScore)
  const muted = useGameStore((s) => s.muted)
  const toggleMuted = useGameStore((s) => s.toggleMuted)

  const start = (): void => {
    unlockAudio()
    setScreen('playing')
  }

  return (
    <div className="overlay start-screen">
      <p className="eyebrow">{COPY.mode}</p>
      <h1>Drift State</h1>
      <p className="tagline">{COPY.tagline}</p>

      <ul className="objective-list">
        {COPY.objectives.map((item) => (
          <li key={item.title}>
            <strong>{item.title}</strong> {item.body}
          </li>
        ))}
      </ul>

      <button type="button" className="btn-primary" onClick={start}>
        Start {RUN_DURATION_SEC}s run
      </button>

      <button type="button" className="btn-ghost btn-small" onClick={toggleMuted}>
        {muted ? 'Sound off' : 'Sound on'}
      </button>

      {highScore > 0 && (
        <p className="meta">
          Best score <strong>{highScore.toLocaleString()}</strong>
        </p>
      )}

      <div className="controls-hint">
        <p>
          <kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd> {COPY.controls.drive}
        </p>
        <p>
          <kbd>S</kbd> {COPY.controls.brake}
        </p>
      </div>
    </div>
  )
}
