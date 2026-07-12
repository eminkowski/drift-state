import type { UrgencyPhase } from './types'
import { TENSION_THRESHOLDS } from './tension-thresholds'

export interface TensionState {
  phase: UrgencyPhase
  /** Combined time + track stress intensity, 0–1. */
  tension: number
  /** Decay speed multiplier near end of run. */
  decayBoost: number
}

export function computeTension(
  timeLeft: number,
  trackStress: number,
  segmentCount: number,
): TensionState {
  const { finalSec, criticalSec, warningSec, rampStartSec } = TENSION_THRESHOLDS

  let timeTension = 0
  if (timeLeft <= finalSec) {
    timeTension = 1
  } else if (timeLeft <= criticalSec) {
    timeTension = 0.72 + ((criticalSec - timeLeft) / (criticalSec - finalSec)) * 0.28
  } else if (timeLeft <= warningSec) {
    timeTension = 0.38 + ((warningSec - timeLeft) / (warningSec - criticalSec)) * 0.34
  } else if (timeLeft <= rampStartSec) {
    timeTension = 0.12 + ((rampStartSec - timeLeft) / (rampStartSec - warningSec)) * 0.26
  }

  const stressCap = Math.max(2, segmentCount * 0.45)
  const stressTension = Math.min(1, trackStress / stressCap)
  const tension = Math.min(1, timeTension * 0.72 + stressTension * 0.28)

  let phase: UrgencyPhase = 'normal'
  if (timeLeft <= finalSec) phase = 'final'
  else if (timeLeft <= criticalSec) phase = 'critical'
  else if (timeLeft <= warningSec) phase = 'warning'

  let decayBoost = 1
  if (timeLeft <= criticalSec) decayBoost = 2
  else if (timeLeft <= rampStartSec) decayBoost = 1.35

  return { phase, tension, decayBoost }
}

export { TENSION_THRESHOLDS } from './tension-thresholds'
