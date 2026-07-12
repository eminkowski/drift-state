import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { GameHudState, RunSummary, Screen } from '../game/types'
import { RUN_DURATION_SEC } from '../game/constants'

interface GameStore {
  screen: Screen
  paused: boolean
  muted: boolean
  hud: GameHudState
  lastRun: RunSummary | null
  highScore: number
  setScreen: (screen: Screen) => void
  setPaused: (paused: boolean) => void
  toggleMuted: () => void
  setHud: (hud: GameHudState) => void
  setLastRun: (summary: RunSummary) => void
  updateHighScore: (score: number) => void
}

const defaultHud: GameHudState = {
  timeLeft: RUN_DURATION_SEC,
  score: 0,
  combo: 1,
  drifting: false,
  comboTier: 0,
  comboLabel: '×1',
  nearMissFlash: 0,
  countdown: null,
  boostFlash: 0,
  driftMeter: 0,
  speed: 0,
  lap: 1,
  bannerMessage: null,
  trackStress: 0,
  urgencyPhase: 'normal',
  tension: 0,
  reversing: false,
}

export const useGameStore = create<GameStore>()(
  persist(
    (set, get) => ({
      screen: 'start',
      paused: false,
      muted: false,
      hud: defaultHud,
      lastRun: null,
      highScore: 0,
      setScreen: (screen) => set({ screen, paused: false }),
      setPaused: (paused) => set({ paused }),
      toggleMuted: () => set({ muted: !get().muted }),
      setHud: (hud) => set({ hud }),
      setLastRun: (summary) => set({ lastRun: summary }),
      updateHighScore: (score) => {
        if (score > get().highScore) {
          set({ highScore: score })
        }
      },
    }),
    {
      name: 'drift-state',
      partialize: (state) => ({ highScore: state.highScore, muted: state.muted }),
    },
  ),
)
