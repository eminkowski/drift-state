import { useEffect, useRef, useState } from 'react'
import { createPixiApp } from '../game/pixi-app'
import type { DriftGame } from '../game/DriftGame'
import { unlockAudio, setAudioMuted } from '../game/audio'
import { useGameStore } from '../state/useGameStore'

export function GameCanvas() {
  const containerRef = useRef<HTMLDivElement>(null)
  const gameRef = useRef<DriftGame | null>(null)
  const [gameReady, setGameReady] = useState(false)
  const screen = useGameStore((s) => s.screen)
  const paused = useGameStore((s) => s.paused)
  const muted = useGameStore((s) => s.muted)
  const setHud = useGameStore((s) => s.setHud)
  const setLastRun = useGameStore((s) => s.setLastRun)
  const setScreen = useGameStore((s) => s.setScreen)
  const setPaused = useGameStore((s) => s.setPaused)
  const updateHighScore = useGameStore((s) => s.updateHighScore)

  useEffect(() => {
    setAudioMuted(muted)
    gameRef.current?.setMuted(muted)
  }, [muted, gameReady])

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    let destroyed = false
    let cleanup: (() => void) | null = null

    createPixiApp(container, {
      onHudUpdate: (hud) => {
        if (!destroyed) setHud(hud)
      },
      onRunEnd: (summary) => {
        if (destroyed) return
        setLastRun(summary)
        updateHighScore(summary.score)
        setPaused(false)
        setScreen('gameover')
      },
      onPauseChange: (paused) => {
        if (!destroyed) setPaused(paused)
      },
    }).then(({ game, destroy }) => {
      if (destroyed) {
        destroy()
        return
      }
      game.setMuted(muted)
      gameRef.current = game
      setGameReady(true)
      cleanup = destroy
    })

    return () => {
      destroyed = true
      setGameReady(false)
      cleanup?.()
      gameRef.current = null
    }
  }, [muted, setHud, setLastRun, setScreen, setPaused, updateHighScore])

  useEffect(() => {
    const game = gameRef.current
    if (!gameReady || !game) return

    if (screen === 'playing') {
      unlockAudio()
      game.start()
    } else {
      game.stop()
      setPaused(false)
    }
  }, [screen, gameReady, setPaused])

  useEffect(() => {
    const game = gameRef.current
    if (!gameReady || !game || screen !== 'playing') return
    if (!paused) {
      game.resume()
    }
  }, [paused, gameReady, screen])

  return <div ref={containerRef} className="game-canvas" />
}
