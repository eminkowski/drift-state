import { DECAY } from './constants'
import type { TrackSegment } from './types'

export function tickSegmentDecay(
  segments: TrackSegment[],
  now: number,
  decayBoost = 1,
): void {
  const wornDuration = DECAY.wornDurationMs / decayBoost

  for (const segment of segments) {
    if (segment.state === 'worn' && segment.wornAt !== null) {
      if (now - segment.wornAt >= wornDuration) {
        segment.state = 'unstable'
        segment.unstableAt = now
      }
    }
  }
}

export function registerSegmentPass(segment: TrackSegment, now: number): boolean {
  if (segment.state === 'gone') return true

  segment.wear += 1

  if (segment.state === 'fresh' && segment.wear >= DECAY.passesToWorn) {
    segment.state = 'worn'
    segment.wornAt = now
    return false
  }

  if (segment.state === 'worn' && segment.wear >= DECAY.passesToWorn + DECAY.passesToUnstable) {
    segment.state = 'unstable'
    segment.unstableAt = now
    return false
  }

  return false
}

export function isUnstableHit(segment: TrackSegment): boolean {
  return segment.state === 'unstable' || segment.state === 'gone'
}
