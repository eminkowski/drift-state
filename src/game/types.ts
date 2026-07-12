export type Screen = 'start' | 'playing' | 'gameover'

export type SegmentState = 'fresh' | 'worn' | 'unstable' | 'gone'

export type UrgencyPhase = 'normal' | 'warning' | 'critical' | 'final'

export interface Vec2 {
  x: number
  y: number
}

export interface CarState {
  x: number
  y: number
  angle: number
  speed: number
  velX: number
  velY: number
  driftAmount: number
  /** Frames remaining where boost max speed applies (Pixi dt units). */
  boostCapFrames: number
}

export interface TrackSegment {
  index: number
  start: Vec2
  end: Vec2
  center: Vec2
  length: number
  angle: number
  wear: number
  state: SegmentState
  wornAt: number | null
  unstableAt: number | null
}

export interface RunSummary {
  score: number
  maxCombo: number
  driftTimeSec: number
  wallsHit: number
  unstableHits: number
  nearMisses: number
  boostsCollected: number
  lapsCompleted: number
}

export interface GameHudState {
  timeLeft: number
  score: number
  combo: number
  drifting: boolean
  comboTier: number
  comboLabel: string
  nearMissFlash: number
  countdown: number | null
  boostFlash: number
  driftMeter: number
  speed: number
  lap: number
  bannerMessage: string | null
  trackStress: number
  urgencyPhase: UrgencyPhase
  tension: number
  reversing: boolean
}

export interface GameCallbacks {
  onHudUpdate: (hud: GameHudState) => void
  onRunEnd: (summary: RunSummary) => void
  onPauseChange: (paused: boolean) => void
}
