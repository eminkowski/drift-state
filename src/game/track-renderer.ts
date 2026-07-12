import { Graphics } from 'pixi.js'
import { COLORS, TRACK_HALF_WIDTH } from './constants'
import type { TrackSegment, Vec2 } from './types'
import { CENTERLINE, segmentColor } from './track'

export interface TrackLayers {
  outerGlow: Graphics
  trackBase: Graphics
  segmentOverlays: Graphics[]
  edgeRim: Graphics
}

/** Smoothed visual centerline — collision still uses straight segments. */
const VISUAL_CENTERLINE = smoothClosedLoop(CENTERLINE, 8)

export function createTrackLayers(segments: TrackSegment[]): TrackLayers {
  const outerGlow = new Graphics()
  const trackBase = new Graphics()
  const edgeRim = new Graphics()
  const segmentOverlays: Graphics[] = []

  drawOuterGlow(outerGlow, VISUAL_CENTERLINE)
  drawTrackBase(trackBase, VISUAL_CENTERLINE)
  drawEdgeRim(edgeRim, VISUAL_CENTERLINE)

  for (const segment of segments) {
    const overlay = new Graphics()
    drawSegmentOverlay(overlay, segment)
    segmentOverlays.push(overlay)
  }

  return { outerGlow, trackBase, segmentOverlays, edgeRim }
}

export function addTrackLayersToStage(layer: ContainerLike, tracks: TrackLayers): void {
  layer.addChild(tracks.outerGlow)
  layer.addChild(tracks.trackBase)
  for (const overlay of tracks.segmentOverlays) {
    layer.addChild(overlay)
  }
  layer.addChild(tracks.edgeRim)
}

export function destroyTrackLayers(tracks: TrackLayers, layer: ContainerLike): void {
  layer.removeChild(tracks.outerGlow)
  tracks.outerGlow.destroy()
  layer.removeChild(tracks.trackBase)
  tracks.trackBase.destroy()
  for (const overlay of tracks.segmentOverlays) {
    layer.removeChild(overlay)
    overlay.destroy()
  }
  layer.removeChild(tracks.edgeRim)
  tracks.edgeRim.destroy()
}

interface ContainerLike {
  addChild: (child: Graphics) => void
  removeChild: (child: Graphics) => void
}

export function drawSegmentOverlay(g: Graphics, segment: TrackSegment): void {
  g.clear()

  if (segment.state === 'fresh') return

  const color = segmentColor(segment.state)
  const alpha =
    segment.state === 'gone' ? 0.35 : segment.state === 'unstable' ? 0.92 : segment.state === 'worn' ? 0.65 : 0.75

  const quad = segmentRibbonQuad(segment.start, segment.end, TRACK_HALF_WIDTH)
  g.poly(quad).fill({ color, alpha })

  if (segment.state === 'unstable') {
    g.poly(quad).stroke({ width: 2, color: 0xff88aa, alpha: 0.55 })
  }
}

export function updateEdgePulse(edgeRim: Graphics, now: number, tension: number): void {
  const pulse = 0.82 + Math.sin(now * 0.003) * 0.1 + tension * 0.08
  edgeRim.alpha = pulse
}

function drawOuterGlow(g: Graphics, points: readonly Vec2[]): void {
  fillRibbon(g, points, TRACK_HALF_WIDTH + 20, COLORS.trackEdge, 0.08)
}

function drawTrackBase(g: Graphics, points: readonly Vec2[]): void {
  fillRibbon(g, points, TRACK_HALF_WIDTH, COLORS.trackFresh, 0.95)
  fillRibbon(g, points, TRACK_HALF_WIDTH - 12, 0x0a1628, 0.8)
}

function drawEdgeRim(g: Graphics, points: readonly Vec2[]): void {
  const { left, right } = ribbonEdges(points, TRACK_HALF_WIDTH)
  strokeEdge(g, left, 5, COLORS.trackEdge, 0.18)
  strokeEdge(g, right, 5, COLORS.trackEdge, 0.18)
  strokeEdge(g, left, 2, COLORS.trackEdge, 0.95)
  strokeEdge(g, right, 2, COLORS.trackEdge, 0.95)
}

function fillRibbon(
  g: Graphics,
  points: readonly Vec2[],
  halfWidth: number,
  color: number,
  alpha: number,
): void {
  const poly = buildRibbonPolygon(points, halfWidth)
  if (poly.length >= 6) {
    g.poly(poly).fill({ color, alpha })
  }
}

function strokeEdge(g: Graphics, edge: Vec2[], width: number, color: number, alpha: number): void {
  if (edge.length < 2) return
  const first = edge[0]!
  g.moveTo(first.x, first.y)
  for (let i = 1; i < edge.length; i++) {
    const p = edge[i]!
    g.lineTo(p.x, p.y)
  }
  g.closePath()
  g.stroke({ width, color, alpha, cap: 'round', join: 'round' })
}

function buildRibbonPolygon(points: readonly Vec2[], halfWidth: number): number[] {
  const { left, right } = ribbonEdges(points, halfWidth)
  const poly: number[] = []

  for (const p of left) {
    poly.push(p.x, p.y)
  }
  for (let i = right.length - 1; i >= 0; i--) {
    const p = right[i]!
    poly.push(p.x, p.y)
  }

  return poly
}

function ribbonEdges(points: readonly Vec2[], halfWidth: number): { left: Vec2[]; right: Vec2[] } {
  const n = points.length
  const left: Vec2[] = []
  const right: Vec2[] = []

  for (let i = 0; i < n; i++) {
    const prev = points[(i - 1 + n) % n]!
    const curr = points[i]!
    const next = points[(i + 1) % n]!
    const offset = miterOffset(prev, curr, next, halfWidth)
    left.push(offset.left)
    right.push(offset.right)
  }

  return { left, right }
}

function miterOffset(prev: Vec2, curr: Vec2, next: Vec2, halfWidth: number): { left: Vec2; right: Vec2 } {
  const inDx = curr.x - prev.x
  const inDy = curr.y - prev.y
  const outDx = next.x - curr.x
  const outDy = next.y - curr.y

  const inLen = Math.hypot(inDx, inDy) || 1
  const outLen = Math.hypot(outDx, outDy) || 1

  const inNx = -inDy / inLen
  const inNy = inDx / inLen
  const outNx = -outDy / outLen
  const outNy = outDx / outLen

  let mx = inNx + outNx
  let my = inNy + outNy
  const mLen = Math.hypot(mx, my)

  if (mLen < 1e-6) {
    return {
      left: { x: curr.x + inNx * halfWidth, y: curr.y + inNy * halfWidth },
      right: { x: curr.x - inNx * halfWidth, y: curr.y - inNy * halfWidth },
    }
  }

  mx /= mLen
  my /= mLen

  const dot = mx * inNx + my * inNy
  let scale = halfWidth / Math.max(Math.abs(dot), 0.3)
  scale = Math.min(scale, halfWidth * 2.2)

  return {
    left: { x: curr.x + mx * scale, y: curr.y + my * scale },
    right: { x: curr.x - mx * scale, y: curr.y - my * scale },
  }
}

function segmentRibbonQuad(start: Vec2, end: Vec2, halfWidth: number): number[] {
  const dx = end.x - start.x
  const dy = end.y - start.y
  const len = Math.hypot(dx, dy) || 1
  const nx = (-dy / len) * halfWidth
  const ny = (dx / len) * halfWidth

  return [
    start.x + nx,
    start.y + ny,
    start.x - nx,
    start.y - ny,
    end.x - nx,
    end.y - ny,
    end.x + nx,
    end.y + ny,
  ]
}

function smoothClosedLoop(points: readonly Vec2[], samplesPerSegment: number): Vec2[] {
  const n = points.length
  const result: Vec2[] = []

  for (let i = 0; i < n; i++) {
    const p0 = points[(i - 1 + n) % n]!
    const p1 = points[i]!
    const p2 = points[(i + 1) % n]!
    const p3 = points[(i + 2) % n]!

    for (let s = 0; s < samplesPerSegment; s++) {
      const t = s / samplesPerSegment
      result.push(catmullRom(p0, p1, p2, p3, t))
    }
  }

  return result
}

function catmullRom(p0: Vec2, p1: Vec2, p2: Vec2, p3: Vec2, t: number): Vec2 {
  const t2 = t * t
  const t3 = t2 * t

  return {
    x:
      0.5 *
      (2 * p1.x +
        (-p0.x + p2.x) * t +
        (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 +
        (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
    y:
      0.5 *
      (2 * p1.y +
        (-p0.y + p2.y) * t +
        (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 +
        (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3),
  }
}

export function drawStartLine(g: Graphics, x: number, y: number, angle: number): void {
  const px = -Math.sin(angle) * TRACK_HALF_WIDTH * 0.88
  const py = Math.cos(angle) * TRACK_HALF_WIDTH * 0.88

  g.clear()
  g.moveTo(x - px, y - py)
  g.lineTo(x + px, y + py)
  g.stroke({ width: 4, color: COLORS.boost, alpha: 0.95, cap: 'round' })
  g.circle(x, y, 7).fill({ color: COLORS.boost, alpha: 0.95 })
  g.circle(x, y, 12).stroke({ width: 2, color: COLORS.boost, alpha: 0.35 })
}
