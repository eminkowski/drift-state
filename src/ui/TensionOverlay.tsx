import type { CSSProperties } from 'react'
import { useGameStore } from '../state/useGameStore'

export function TensionOverlay() {
  const hud = useGameStore((s) => s.hud)
  const screen = useGameStore((s) => s.screen)
  const paused = useGameStore((s) => s.paused)

  if (screen !== 'playing' || paused || hud.countdown !== null) {
    return null
  }

  const tension = hud.tension
  if (tension <= 0.05) return null

  return (
    <div
      className={`tension-overlay phase-${hud.urgencyPhase}`}
      style={{ '--tension': tension } as CSSProperties}
      aria-hidden
    />
  )
}
