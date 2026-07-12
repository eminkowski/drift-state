import type { TrackSegment, Vec2 } from './types'
import { COLORS, TRACK } from './constants'

export function getTrackLimit(trackHalfWidth: number, carRadius: number, inset: number): number {
  return trackHalfWidth - carRadius * inset
}

/** Closed-loop circuit centerline (figure-eight-ish oval). */
export const CENTERLINE: Vec2[] = [
  { x: 200, y: 520 },
  { x: 420, y: 520 },
  { x: 620, y: 420 },
  { x: 720, y: 260 },
  { x: 680, y: 120 },
  { x: 520, y: 60 },
  { x: 320, y: 100 },
  { x: 180, y: 220 },
  { x: 120, y: 360 },
  { x: 140, y: 460 },
]

export function buildTrackSegments(): TrackSegment[] {
  const segments: TrackSegment[] = []
  const points = CENTERLINE

  for (let i = 0; i < points.length; i++) {
    const start = points[i]!
    const end = points[(i + 1) % points.length]!
    const dx = end.x - start.x
    const dy = end.y - start.y
    const length = Math.hypot(dx, dy)
    const angle = Math.atan2(dy, dx)

    segments.push({
      index: i,
      start,
      end,
      center: { x: (start.x + end.x) / 2, y: (start.y + end.y) / 2 },
      length,
      angle,
      wear: 0,
      state: 'fresh',
      wornAt: null,
      unstableAt: null,
    })
  }

  return segments
}

export function getSpawnPoint(): { x: number; y: number; angle: number } {
  const a = CENTERLINE[0]!
  const b = CENTERLINE[1]!
  return {
    x: a.x,
    y: a.y,
    angle: Math.atan2(b.y - a.y, b.x - a.x),
  }
}

export function nearestTrackInfo(
  x: number,
  y: number,
  segments: TrackSegment[],
  carRadius = 0,
): {
  segment: TrackSegment
  segmentT: number
  distance: number
  onTrack: boolean
  normalX: number
  normalY: number
} {
  let bestDist = Number.POSITIVE_INFINITY
  let bestSegment = segments[0]!
  let bestT = 0
  let bestNx = 0
  let bestNy = 0

  for (const segment of segments) {
    const { start, end, length } = segment
    const dx = end.x - start.x
    const dy = end.y - start.y
    const t = Math.max(0, Math.min(1, ((x - start.x) * dx + (y - start.y) * dy) / (length * length || 1)))
    const px = start.x + dx * t
    const py = start.y + dy * t
    const dist = Math.hypot(x - px, y - py)

    if (dist < bestDist) {
      bestDist = dist
      bestSegment = segment
      bestT = t
      const nx = x - px
      const ny = y - py
      const nLen = Math.hypot(nx, ny) || 1
      bestNx = nx / nLen
      bestNy = ny / nLen
    }
  }

  const trackLimit = getTrackLimit(TRACK.halfWidth, carRadius, TRACK.collisionRadiusInset)
  const onTrack = bestDist <= trackLimit && bestSegment.state !== 'gone'

  return {
    segment: bestSegment,
    segmentT: bestT,
    distance: bestDist,
    onTrack,
    normalX: bestNx,
    normalY: bestNy,
  }
}

export function segmentColor(state: TrackSegment['state']): number {
  switch (state) {
    case 'fresh':
      return COLORS.trackFresh
    case 'worn':
      return COLORS.trackWorn
    case 'unstable':
      return COLORS.trackUnstable
    case 'gone':
      return COLORS.trackGone
  }
}
