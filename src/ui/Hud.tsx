import { DRIFT_SCORE_THRESHOLD } from '../game/constants'
import { COPY, urgencyLabel, urgencyTimerClass } from '../data/copy'
import { formatCombo } from '../lib/format'
import { useGameStore } from '../state/useGameStore'

export function Hud() {
  const hud = useGameStore((s) => s.hud)

  if (hud.countdown !== null) {
    return (
      <div className="countdown-overlay">
        <span className="countdown-value">{hud.countdown === 0 ? 'GO' : hud.countdown}</span>
        <p className="countdown-sub">{COPY.countdownSub}</p>
      </div>
    )
  }

  const driftPct = Math.round(hud.driftMeter * 100)
  const driftActive = hud.driftMeter >= DRIFT_SCORE_THRESHOLD
  const urgencyLabelText = urgencyLabel(hud.urgencyPhase)
  const timerClass = urgencyTimerClass(hud.urgencyPhase)

  return (
    <div className="hud-shell">
      <div className="hud">
        <div className="hud-block hud-panel">
          <span className="hud-label">Time</span>
          <span className={`hud-value ${timerClass}`}>{Math.ceil(hud.timeLeft)}s</span>
          <span className="hud-sub">Lap {hud.lap}</span>
        </div>

        <div className="hud-block hud-center hud-panel">
          {urgencyLabelText ? (
            <span className={`hud-urgency mode-${hud.urgencyPhase}`}>{urgencyLabelText}</span>
          ) : (
            <span className="hud-label">Score</span>
          )}
          <span className={`hud-value score ${hud.boostFlash > 0 ? 'boost-flash' : ''}`}>
            {hud.score.toLocaleString()}
          </span>
          {hud.nearMissFlash > 0 && <span className="near-miss-pop">{COPY.nearMiss()}</span>}
        </div>

        <div className={`hud-block hud-combo hud-panel ${hud.drifting ? 'active' : ''} tier-${hud.comboTier}`}>
          <span className="hud-label">Combo</span>
          <span className="hud-value">
            {hud.comboTier >= 2 ? hud.comboLabel : formatCombo(hud.combo)}
          </span>
        </div>
      </div>

      {hud.bannerMessage && (
        <div className="run-banner" key={hud.bannerMessage}>
          {hud.bannerMessage}
        </div>
      )}

      <div className="hud-bottom">
        <div className="drift-meter hud-panel">
          <span className="hud-label">Drift</span>
          <div className="drift-meter-track">
            <div
              className={`drift-meter-fill ${driftActive ? 'active' : ''}`}
              style={{ width: `${driftPct}%` }}
            />
            <div
              className="drift-meter-threshold"
              style={{ left: `${DRIFT_SCORE_THRESHOLD * 100}%` }}
            />
          </div>
        </div>

        <div className="hud-bottom-right">
          {hud.trackStress > 0 && (
            <span className="track-stress">{hud.trackStress} worn sections</span>
          )}
          <span className={`speed-readout ${hud.reversing ? 'speed-reverse' : ''}`}>
            {hud.reversing ? '↩ ' : ''}
            {hud.speed} km/h
          </span>
        </div>
      </div>
    </div>
  )
}
