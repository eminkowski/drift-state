import { COMBO_TIERS, SCORING, CAR, DECAY } from './constants'
import { dtToSec } from './time'

export interface ScoreState {
  score: number
  combo: number
  maxCombo: number
  driftTimeSec: number
  wallsHit: number
  unstableHits: number
  nearMisses: number
  boostsCollected: number
  lastComboTier: number
}

export function createScoreState(): ScoreState {
  return {
    score: 0,
    combo: 1,
    maxCombo: 1,
    driftTimeSec: 0,
    wallsHit: 0,
    unstableHits: 0,
    nearMisses: 0,
    boostsCollected: 0,
    lastComboTier: 0,
  }
}

export function getComboTier(combo: number): { tier: number; label: string } {
  let tier = 0
  let label: string = COMBO_TIERS[0]!.label
  for (let i = 0; i < COMBO_TIERS.length; i++) {
    if (combo >= COMBO_TIERS[i]!.min) {
      tier = i
      label = COMBO_TIERS[i]!.label
    }
  }
  return { tier, label }
}

export function updateScore(
  state: ScoreState,
  drifting: boolean,
  dt: number,
  reversing = false,
): number | null {
  const dtSec = dtToSec(dt)
  state.score += SCORING.survivalPerSecond * dtSec

  if (drifting && !reversing) {
    state.driftTimeSec += dtSec
    state.combo = Math.min(SCORING.maxCombo, state.combo + SCORING.comboRampPerFrame * dt)
    state.score += SCORING.driftBasePerFrame * state.combo * dt
    state.maxCombo = Math.max(state.maxCombo, state.combo)
  } else if (reversing) {
    state.combo = Math.max(1, state.combo - CAR.reverseComboDecay * dt)
  } else {
    state.combo = Math.max(1, state.combo - 0.025 * dt)
  }

  const { tier } = getComboTier(state.combo)
  if (tier > state.lastComboTier) {
    state.lastComboTier = tier
    return tier
  }
  return null
}

export function resetCombo(state: ScoreState): void {
  if (SCORING.wallComboPenalty) {
    state.combo = 1
    state.lastComboTier = 0
  }
}

export function registerWallHit(state: ScoreState): void {
  state.wallsHit += 1
  resetCombo(state)
}

export function registerUnstableHit(state: ScoreState): void {
  state.unstableHits += 1
  if (DECAY.unstableComboReset) {
    resetCombo(state)
  }
}

export function registerNearMiss(state: ScoreState): void {
  state.nearMisses += 1
  state.score += SCORING.nearMissBonus
}

export function registerBoost(state: ScoreState): void {
  state.boostsCollected += 1
  state.score += SCORING.boostBonus
}
