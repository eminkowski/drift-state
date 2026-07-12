import { Container, Graphics } from 'pixi.js'
import { COLORS } from './constants'
import { dtToSec } from './time'

interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  maxLife: number
  size: number
  color: number
  graphic: Graphics
}

export class ParticleSystem {
  readonly container = new Container()
  private particles: Particle[] = []

  spawnBurst(x: number, y: number, count: number, color: number = COLORS.particle): void {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4
      const speed = 1.5 + Math.random() * 3
      const graphic = new Graphics()
      const size = 2 + Math.random() * 3
      graphic.circle(0, 0, size).fill({ color, alpha: 0.9 })
      graphic.x = x
      graphic.y = y
      this.container.addChild(graphic)
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 1,
        maxLife: 0.4 + Math.random() * 0.4,
        size,
        color,
        graphic,
      })
    }
  }

  spawnTrail(x: number, y: number, driftAmount: number): void {
    if (driftAmount < 0.2) return
    if (Math.random() > 0.35 + driftAmount * 0.45) return

    const graphic = new Graphics()
    const size = 2 + driftAmount * 4
    graphic.circle(0, 0, size).fill({ color: COLORS.trail, alpha: 0.3 + driftAmount * 0.5 })
    graphic.circle(0, 0, size * 0.4).fill({ color: 0xffffff, alpha: 0.15 + driftAmount * 0.2 })
    graphic.x = x + (Math.random() - 0.5) * 8
    graphic.y = y + (Math.random() - 0.5) * 8
    this.container.addChild(graphic)
    this.particles.push({
      x: graphic.x,
      y: graphic.y,
      vx: (Math.random() - 0.5) * 0.4,
      vy: (Math.random() - 0.5) * 0.4,
      life: 1,
      maxLife: 0.2 + driftAmount * 0.4,
      size,
      color: COLORS.trail,
      graphic,
    })
  }

  update(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i]!
      p.life -= dtToSec(dt) / p.maxLife
      p.x += p.vx * dt
      p.y += p.vy * dt
      p.graphic.x = p.x
      p.graphic.y = p.y
      p.graphic.alpha = Math.max(0, p.life * 0.8)
      p.graphic.scale.set(0.5 + p.life * 0.5)

      if (p.life <= 0) {
        this.container.removeChild(p.graphic)
        p.graphic.destroy()
        this.particles.splice(i, 1)
      }
    }
  }

  clear(): void {
    for (const p of this.particles) {
      this.container.removeChild(p.graphic)
      p.graphic.destroy()
    }
    this.particles = []
  }
}
