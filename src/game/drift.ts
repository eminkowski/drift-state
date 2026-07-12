import { CAR, DRIFT_SCORE_THRESHOLD } from './constants'
import type { CarState } from './types'

export function isDrifting(car: CarState): boolean {
  return car.driftAmount > DRIFT_SCORE_THRESHOLD && car.speed > CAR.minDriftSpeed
}
