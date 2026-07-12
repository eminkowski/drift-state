import { GameCanvas } from '../ui/GameCanvas'
import { StartScreen } from '../ui/StartScreen'
import { GameOverScreen } from '../ui/GameOverScreen'
import { PauseScreen } from '../ui/PauseScreen'
import { Hud } from '../ui/Hud'
import { TensionOverlay } from '../ui/TensionOverlay'
import { useGameStore } from '../state/useGameStore'

export function App() {
  const screen = useGameStore((s) => s.screen)
  const paused = useGameStore((s) => s.paused)

  return (
    <div className="app">
      <GameCanvas />
      {screen === 'playing' && !paused && <TensionOverlay />}
      {screen === 'playing' && !paused && <Hud />}
      {screen === 'playing' && paused && <PauseScreen />}
      {screen === 'start' && <StartScreen />}
      {screen === 'gameover' && <GameOverScreen />}
    </div>
  )
}
