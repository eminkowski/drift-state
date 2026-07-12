import { Application } from 'pixi.js'
import { DriftGame } from './DriftGame'
import { COLORS } from './constants'
import type { GameCallbacks } from './types'

export async function createPixiApp(
  container: HTMLElement,
  callbacks: GameCallbacks,
): Promise<{ app: Application; game: DriftGame; destroy: () => void }> {
  const app = new Application()
  await app.init({
    resizeTo: container,
    background: COLORS.background,
    antialias: true,
    resolution: Math.min(window.devicePixelRatio, 2),
    autoDensity: true,
  })

  container.appendChild(app.canvas)

  const game = new DriftGame(callbacks)
  app.stage.addChild(game.world)

  const resize = (): void => {
    game.setViewport(app.screen.width, app.screen.height)
  }
  resize()
  window.addEventListener('resize', resize)

  app.ticker.add((ticker) => {
    game.update(ticker.deltaTime)
  })

  const destroy = (): void => {
    window.removeEventListener('resize', resize)
    game.destroy()
    app.destroy(true, { children: true })
  }

  return { app, game, destroy }
}
