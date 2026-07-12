import { Container, Graphics } from 'pixi.js'
import { BOOST, COLORS } from './constants'
import type { TrackSegment } from './types'

export interface BoostPickup {
  x: number
  y: number
  active: boolean
  graphic: Graphics
  ring: Graphics
}

export function createBoosts(segments: TrackSegment[]): BoostPickup[] {
  const boosts: BoostPickup[] = []

  for (const index of BOOST.segmentIndices) {
    const segment = segments[index]
    if (!segment) continue

    const graphic = new Graphics()
    const ring = new Graphics()
    drawBoost(graphic, 1)
    drawBoostRing(ring, 1)

    graphic.x = segment.center.x
    graphic.y = segment.center.y
    ring.x = segment.center.x
    ring.y = segment.center.y

    boosts.push({
      x: segment.center.x,
      y: segment.center.y,
      active: true,
      graphic,
      ring,
    })
  }

  return boosts
}

function drawBoost(g: Graphics, alpha: number): void {
  g.clear()
  g.star(0, 0, 4, BOOST.radius * 0.55, BOOST.radius * 0.25).fill({
    color: COLORS.boost,
    alpha,
  })
}

function drawBoostRing(g: Graphics, alpha: number): void {
  g.clear()
  g.circle(0, 0, BOOST.radius).stroke({
    width: 2,
    color: COLORS.boost,
    alpha: alpha * 0.5,
  })
}

export function addBoostsToStage(layer: Container, boosts: BoostPickup[]): void {
  for (const boost of boosts) {
    layer.addChild(boost.ring)
    layer.addChild(boost.graphic)
  }
}

export function updateBoostVisuals(boosts: BoostPickup[], now: number): void {
  for (let i = 0; i < boosts.length; i++) {
    const boost = boosts[i]!
    if (!boost.active) {
      boost.graphic.visible = false
      boost.ring.visible = false
      continue
    }

    const pulse = 0.7 + Math.sin(now * 0.006 + i * 2) * 0.3
    boost.graphic.alpha = pulse
    boost.graphic.rotation = now * 0.002
    boost.ring.scale.set(1 + Math.sin(now * 0.004 + i) * 0.15)
    boost.ring.alpha = 0.3 + pulse * 0.3
  }
}

export function findBoostCollision(
  boosts: BoostPickup[],
  x: number,
  y: number,
): BoostPickup | null {
  for (const boost of boosts) {
    if (!boost.active) continue
    if (Math.hypot(x - boost.x, y - boost.y) <= BOOST.radius) {
      return boost
    }
  }
  return null
}

export function collectBoost(boost: BoostPickup): void {
  boost.active = false
  boost.graphic.visible = false
  boost.ring.visible = false
}

export function destroyBoosts(boosts: BoostPickup[], layer: Container): void {
  for (const boost of boosts) {
    layer.removeChild(boost.graphic)
    layer.removeChild(boost.ring)
    boost.graphic.destroy()
    boost.ring.destroy()
  }
}
