import { RUN_DURATION_SEC, SCORING } from '../game/constants'
import type { RunSummary, UrgencyPhase } from '../game/types'

export const COPY = {
  mode: 'Score attack',
  countdownSub: `Score attack · ${RUN_DURATION_SEC}s · keep looping`,
  tagline: `You get ${RUN_DURATION_SEC} seconds on one track. Loop it as many times as you can and chase the highest score.`,
  objectives: [
    {
      title: 'No finish line.',
      body: 'The timer counts down while you keep driving the same loop.',
    },
    {
      title: 'Drift to score.',
      body: 'Turn hard at speed to slide through corners. Hold Space for a tighter drift and bigger combo.',
    },
    {
      title: 'Track wears out.',
      body: 'Sections you drive over again fade, then turn red. Red sections break your combo.',
    },
    {
      title: 'Pick up yellow boosts',
      body: 'on the track for speed and bonus score.',
    },
  ],
  controls: {
    drive: 'or arrow keys to drive',
    brake: 'or ↓ to brake · Space for handbrake drift',
  },
  banners: {
    postGo: 'Turn hard at speed to drift. Space tightens the slide.',
    trackWorn: 'Track is failing. Your old lines are wearing out',
    trackUnstable: 'Red sections are unstable. Avoid them or lose combo',
    lap2: 'Lap 2. Same track, fewer safe lines',
    lapN: (lap: number) => `Lap ${lap}. Push your score higher`,
  },
  urgency: {
    warning: { label: 'Final stretch', banner: 'Final stretch. Track decay is accelerating' },
    critical: { label: 'Push it', banner: 'Push your score. Time is running out' },
    final: { label: 'Last seconds', banner: 'Last seconds!' },
  },
  nearMiss: (bonus = SCORING.nearMissBonus) => `Near miss +${bonus}`,
} as const

export function urgencyBanner(phase: UrgencyPhase): string | null {
  if (phase === 'warning') return COPY.urgency.warning.banner
  if (phase === 'critical') return COPY.urgency.critical.banner
  if (phase === 'final') return COPY.urgency.final.banner
  return null
}

export function urgencyLabel(phase: UrgencyPhase): string | null {
  if (phase === 'warning') return COPY.urgency.warning.label
  if (phase === 'critical') return COPY.urgency.critical.label
  if (phase === 'final') return COPY.urgency.final.label
  return null
}

export function urgencyTimerClass(phase: UrgencyPhase): string {
  if (phase === 'final') return 'timer-final'
  if (phase === 'critical') return 'timer-critical'
  if (phase === 'warning') return 'timer-warning'
  return ''
}

export const RUN_SUMMARY_FIELDS: {
  key: keyof RunSummary | 'best'
  label: string
  format: (run: RunSummary, highScore: number) => string
}[] = [
  { key: 'score', label: 'Score', format: (r) => r.score.toLocaleString() },
  { key: 'lapsCompleted', label: 'Laps', format: (r) => String(r.lapsCompleted) },
  { key: 'maxCombo', label: 'Max combo', format: (r) => `×${r.maxCombo.toFixed(1)}` },
  { key: 'driftTimeSec', label: 'Drift time', format: (r) => `${r.driftTimeSec}s` },
  { key: 'nearMisses', label: 'Near misses', format: (r) => String(r.nearMisses) },
  { key: 'boostsCollected', label: 'Boosts', format: (r) => String(r.boostsCollected) },
  { key: 'wallsHit', label: 'Wall hits', format: (r) => String(r.wallsHit) },
  { key: 'best', label: 'Best', format: (_, highScore) => highScore.toLocaleString() },
]
