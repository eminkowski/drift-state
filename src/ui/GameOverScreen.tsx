import { RUN_DURATION_SEC } from '../game/constants'
import { RUN_SUMMARY_FIELDS } from '../data/copy'
import { useGameStore } from '../state/useGameStore'

export function GameOverScreen() {
  const lastRun = useGameStore((s) => s.lastRun)
  const highScore = useGameStore((s) => s.highScore)
  const setScreen = useGameStore((s) => s.setScreen)

  if (!lastRun) return null

  const isRecord = lastRun.score >= highScore && lastRun.score > 0

  return (
    <div className="overlay gameover-screen">
      <p className="eyebrow">Time&apos;s up</p>
      <h1>{isRecord ? 'New record' : 'Run over'}</h1>
      <p className="tagline">
        You drove {lastRun.lapsCompleted} full lap{lastRun.lapsCompleted === 1 ? '' : 's'} in{' '}
        {RUN_DURATION_SEC} seconds. Beat your score next time.
      </p>

      <div className="summary-grid">
        {RUN_SUMMARY_FIELDS.map((field) => (
          <div className="summary-item" key={field.key}>
            <span className="summary-label">{field.label}</span>
            <span className="summary-value">{field.format(lastRun, highScore)}</span>
          </div>
        ))}
      </div>

      <div className="actions">
        <button type="button" className="btn-primary" onClick={() => setScreen('playing')}>
          Try again
        </button>
        <button type="button" className="btn-ghost" onClick={() => setScreen('start')}>
          Menu
        </button>
      </div>
    </div>
  )
}
