import { Container, Graphics } from 'pixi.js'
import {
  CAR,
  CAMERA,
  COLORS,
  COOLDOWNS,
  COUNTDOWN_SEC,
  FEEDBACK,
  NEAR_MISS,
  RUN_DURATION_SEC,
  TRACK,
} from './constants'
import { COPY, urgencyBanner } from '../data/copy'
import { formatSpeedForHud, roundOneDecimal } from '../lib/format'
import { isDrifting } from './drift'
import { dtToSec } from './time'
import { InputManager } from './input'
import {
  createCar,
  updateCarPhysics,
  applyWallBounce,
  applyTractionLoss,
  applyBoostImpulse,
  pushCarOntoTrack,
  isMovingReverse,
} from './physics'
import {
  buildTrackSegments,
  getSpawnPoint,
  getTrackLimit,
  nearestTrackInfo,
} from './track'
import {
  createTrackLayers,
  addTrackLayersToStage,
  destroyTrackLayers,
  drawSegmentOverlay,
  updateEdgePulse,
  drawStartLine,
  type TrackLayers,
} from './track-renderer'
import {
  createScoreState,
  updateScore,
  registerWallHit,
  registerUnstableHit,
  registerNearMiss,
  registerBoost,
  getComboTier,
} from './scoring'
import { tickSegmentDecay, registerSegmentPass, isUnstableHit } from './track-decay'
import { ParticleSystem } from './particles'
import {
  createBoosts,
  addBoostsToStage,
  updateBoostVisuals,
  findBoostCollision,
  collectBoost,
  destroyBoosts,
  type BoostPickup,
} from './boosts'
import * as audio from './audio'
import { computeTension, TENSION_THRESHOLDS } from './tension'
import type { CarState, GameCallbacks, TrackSegment, UrgencyPhase } from './types'

export class DriftGame {
  readonly world = new Container()
  private readonly bgLayer = new Container()
  private readonly trackLayer = new Container()
  private readonly boostLayer = new Container()
  private readonly particleLayer = new Container()
  private readonly carLayer = new Container()
  private readonly camera = new Container()
  private startLine: Graphics | null = null

  private carGraphic = new Graphics()
  private carGlow = new Graphics()
  private carRing = new Graphics()
  private trackLayers: TrackLayers | null = null
  private segmentRenderState: SegmentStateKey[] = []
  private boosts: BoostPickup[] = []

  private car: CarState
  private segments: TrackSegment[]
  private input: InputManager
  private particles: ParticleSystem
  private score = createScoreState()

  private running = false
  private paused = false
  private elapsedSec = 0
  private countdownSec = COUNTDOWN_SEC
  private lastSegmentIndex = -1
  private wallCooldown = 0
  private unstableCooldown = 0
  private nearMissCooldown = 0
  private shake = 0
  private nearMissFlash = 0
  private boostFlash = 0
  private wasDrifting = false
  private lap = 1
  private completedLaps = 0
  private bannerMessage = ''
  private bannerUntil = 0
  private sawWornBanner = false
  private sawUnstableBanner = false
  private postGoHintShown = false
  private sawWarningPhase = false
  private sawCriticalPhase = false
  private sawFinalPhase = false
  private lastTimeTickSec = -1
  private reverseSoundCooldown = 0
  private wasReversing = false
  private gridGraphic: Graphics | null = null
  private ambientGlow: Graphics | null = null
  private tensionOverlay: Graphics | null = null

  private callbacks: GameCallbacks
  private viewportW = 800
  private viewportH = 600
  private cameraX = 0
  private cameraY = 0

  constructor(callbacks: GameCallbacks) {
    this.callbacks = callbacks
    this.input = new InputManager()
    this.particles = new ParticleSystem()
    this.segments = buildTrackSegments()

    const spawn = getSpawnPoint()
    this.car = createCar(spawn.x, spawn.y, spawn.angle)

    this.camera.addChild(this.bgLayer)
    this.camera.addChild(this.trackLayer)
    this.camera.addChild(this.boostLayer)
    this.camera.addChild(this.particleLayer)
    this.camera.addChild(this.carLayer)
    this.world.addChild(this.camera)

    this.particleLayer.addChild(this.particles.container)
    this.buildBackground()
    this.buildTrackGraphics()
    this.buildStartLine()
    this.buildBoosts()
    this.buildCarGraphics()
  }

  setViewport(width: number, height: number): void {
    this.viewportW = width
    this.viewportH = height
  }

  setMuted(muted: boolean): void {
    audio.setAudioMuted(muted)
  }

  start(): void {
    const spawn = getSpawnPoint()
    this.resetRunState(spawn)
    this.running = true
    audio.playCountdown(Math.ceil(this.countdownSec))
    this.updateCarVisual()
    this.emitHud()
  }

  private resetRunState(spawn: { x: number; y: number; angle: number }): void {
    this.car = createCar(spawn.x, spawn.y, spawn.angle)
    this.score = createScoreState()
    this.segments = buildTrackSegments()
    this.rebuildTrackGraphics()
    this.rebuildBoosts()
    this.particles.clear()
    this.elapsedSec = 0
    this.countdownSec = COUNTDOWN_SEC
    this.lastSegmentIndex = -1
    this.wallCooldown = 0
    this.unstableCooldown = 0
    this.nearMissCooldown = 0
    this.shake = 0
    this.nearMissFlash = 0
    this.boostFlash = 0
    this.wasDrifting = false
    this.lap = 1
    this.completedLaps = 0
    this.bannerMessage = ''
    this.bannerUntil = 0
    this.sawWornBanner = false
    this.sawUnstableBanner = false
    this.postGoHintShown = false
    this.sawWarningPhase = false
    this.sawCriticalPhase = false
    this.sawFinalPhase = false
    this.lastTimeTickSec = -1
    this.reverseSoundCooldown = 0
    this.wasReversing = false
    this.paused = false
    this.cameraX = this.viewportW / 2 - spawn.x
    this.cameraY = this.viewportH / 2 - spawn.y
  }

  stop(): void {
    this.running = false
    this.paused = false
    audio.stopDriftLoop()
  }

  resume(): void {
    if (!this.running) return
    this.paused = false
    this.callbacks.onPauseChange(false)
  }

  togglePause(): void {
    if (!this.running || this.countdownSec > 0) return
    this.paused = !this.paused
    if (this.paused) audio.stopDriftLoop()
    this.callbacks.onPauseChange(this.paused)
    this.emitHud()
  }

  destroy(): void {
    this.running = false
    this.input.destroy()
    this.particles.clear()
    destroyBoosts(this.boosts, this.boostLayer)
    audio.stopDriftLoop()
  }

  update(dt: number): void {
    if (!this.running) return

    if (this.input.consumePauseRequest()) {
      this.togglePause()
    }

    if (this.paused) return

    const dtNorm = Math.min(dt, 3)

    if (this.countdownSec > 0) {
      this.countdownSec -= dtToSec(dtNorm)
      if (this.countdownSec <= 0) {
        this.countdownSec = 0
        audio.playGo()
        if (!this.postGoHintShown) {
          this.postGoHintShown = true
          this.showBanner(COPY.banners.postGo, 4.5)
        }
      } else {
        const sec = Math.ceil(this.countdownSec)
        if (sec !== Math.ceil(this.countdownSec + dtToSec(dtNorm))) {
          audio.playCountdown(sec)
        }
      }
      this.emitHud()
      this.updateCamera(dtNorm)
      return
    }

    this.elapsedSec += dtToSec(dtNorm)

    if (this.elapsedSec >= RUN_DURATION_SEC) {
      this.endRun()
      return
    }

    const input = this.input.getState()
    updateCarPhysics(this.car, input.throttle, input.steer, input.handbrake, dtNorm)

    const trackInfo = nearestTrackInfo(this.car.x, this.car.y, this.segments, CAR.radius)
    const now = performance.now()
    const timeLeft = Math.max(0, RUN_DURATION_SEC - this.elapsedSec)
    const trackStress = this.segments.filter((s) => s.state === 'worn' || s.state === 'unstable').length
    const tensionState = computeTension(timeLeft, trackStress, this.segments.length)
    this.updateUrgencyMilestones(timeLeft, tensionState.phase)

    const prevStates = this.segments.map((s) => s.state)
    tickSegmentDecay(this.segments, now, tensionState.decayBoost)
    for (let i = 0; i < this.segments.length; i++) {
      const segment = this.segments[i]!
      if (this.segments[i]!.state !== prevStates[i]) {
        this.markSegmentDirty(i)
        if (prevStates[i] !== 'worn' && segment.state === 'worn' && !this.sawWornBanner) {
          this.sawWornBanner = true
          this.showBanner(COPY.banners.trackWorn, 3.5)
        }
        if (prevStates[i] !== 'unstable' && segment.state === 'unstable' && !this.sawUnstableBanner) {
          this.sawUnstableBanner = true
          this.showBanner(COPY.banners.trackUnstable, 3.5)
        }
      }
    }

    if (trackInfo.segment.index !== this.lastSegmentIndex && trackInfo.onTrack) {
      const prevIndex = this.lastSegmentIndex
      const becameUnstable = registerSegmentPass(trackInfo.segment, now)
      if (becameUnstable) {
        this.markSegmentDirty(trackInfo.segment.index)
      }

      const finishIndex = this.segments.length - 1
      if (trackInfo.segment.index === 0 && prevIndex === finishIndex) {
        this.completedLaps += 1
        this.lap += 1
        this.showBanner(
          this.lap === 2 ? COPY.banners.lap2 : COPY.banners.lapN(this.lap),
          2.8,
        )
      }

      this.lastSegmentIndex = trackInfo.segment.index
    }

    if (!trackInfo.onTrack && this.wallCooldown <= 0) {
      pushCarOntoTrack(this.car, trackInfo.normalX, trackInfo.normalY, trackInfo.distance, TRACK.halfWidth)
      applyWallBounce(this.car, trackInfo.normalX, trackInfo.normalY)
      registerWallHit(this.score)
      this.particles.spawnBurst(this.car.x, this.car.y, 12, COLORS.trackUnstable)
      audio.playWallHit()
      this.shake = FEEDBACK.shakeWall
      this.wallCooldown = COOLDOWNS.wall
    }

    if (isUnstableHit(trackInfo.segment) && trackInfo.onTrack && this.unstableCooldown <= 0) {
      registerUnstableHit(this.score)
      applyTractionLoss(this.car)
      this.particles.spawnBurst(this.car.x, this.car.y, 16, COLORS.trackUnstable)
      audio.playUnstable()
      this.shake = FEEDBACK.shakeUnstable
      this.unstableCooldown = COOLDOWNS.unstable
    }

    const trackEdgeLimit = getTrackLimit(TRACK.halfWidth, CAR.radius, TRACK.collisionRadiusInset)
    const nearEdge = trackInfo.onTrack && trackInfo.distance >= trackEdgeLimit * NEAR_MISS.edgeRatio
    if (nearEdge && this.nearMissCooldown <= 0 && this.car.speed > CAR.minDriftSpeed) {
      registerNearMiss(this.score)
      this.particles.spawnBurst(this.car.x, this.car.y, 6, COLORS.nearMiss)
      audio.playNearMiss()
      this.nearMissFlash = 1
      this.nearMissCooldown = NEAR_MISS.cooldownFrames
    }

    const hitBoost = findBoostCollision(this.boosts, this.car.x, this.car.y)
    if (hitBoost) {
      collectBoost(hitBoost)
      applyBoostImpulse(this.car)
      registerBoost(this.score)
      this.particles.spawnBurst(hitBoost.x, hitBoost.y, 18, COLORS.boost)
      audio.playBoost()
      this.boostFlash = 1
      this.shake = FEEDBACK.shakeBoost
    }

    if (this.wallCooldown > 0) this.wallCooldown -= dtNorm
    if (this.unstableCooldown > 0) this.unstableCooldown -= dtNorm
    if (this.nearMissCooldown > 0) this.nearMissCooldown -= dtNorm
    if (this.reverseSoundCooldown > 0) this.reverseSoundCooldown -= dtNorm

    const reversing = isMovingReverse(this.car)
    if (reversing && !this.wasReversing && this.reverseSoundCooldown <= 0) {
      audio.playReverseWarning()
      this.reverseSoundCooldown = COOLDOWNS.reverseSound
    }
    this.wasReversing = reversing

    if (this.shake > 0) this.shake *= 0.86
    if (this.nearMissFlash > 0) this.nearMissFlash = Math.max(0, this.nearMissFlash - 0.06 * dtNorm)
    if (this.boostFlash > 0) this.boostFlash = Math.max(0, this.boostFlash - 0.08 * dtNorm)

    const drifting = isDrifting(this.car)
    const tierUp = updateScore(this.score, drifting, dtNorm, reversing)
    if (tierUp !== null) {
      audio.playComboTier(tierUp)
    }

    if (drifting) {
      if (!this.wasDrifting) audio.startDriftLoop(this.car.driftAmount)
      else audio.updateDriftLoop(this.car.driftAmount)
      this.particles.spawnTrail(this.car.x, this.car.y, this.car.driftAmount)
    } else if (this.wasDrifting) {
      audio.stopDriftLoop()
    }
    this.wasDrifting = drifting

    this.particles.update(dtNorm)
    this.updateCarVisual(now)
    this.updateCamera(dtNorm)
    this.updateTrackVisuals(now, tensionState.tension)
    updateBoostVisuals(this.boosts, now)
    if (this.trackLayers) {
      updateEdgePulse(this.trackLayers.edgeRim, now, tensionState.tension)
    }
    this.updateTensionVisuals(tensionState.tension, now)
    this.emitHud(timeLeft, trackStress, tensionState, reversing, drifting)
  }

  private updateUrgencyMilestones(timeLeft: number, phase: UrgencyPhase): void {
    if (phase === 'warning' && !this.sawWarningPhase) {
      this.sawWarningPhase = true
      this.showBanner(urgencyBanner(phase)!, 3)
      audio.playFinalStretch()
    }
    if (phase === 'critical' && !this.sawCriticalPhase) {
      this.sawCriticalPhase = true
      this.showBanner(urgencyBanner(phase)!, 2.5)
      audio.playFinalStretch()
    }
    if (phase === 'final' && !this.sawFinalPhase) {
      this.sawFinalPhase = true
      this.showBanner(urgencyBanner(phase)!, 2)
      audio.playLastSeconds()
    }

    const sec = Math.ceil(timeLeft)
    if (timeLeft <= TENSION_THRESHOLDS.criticalSec && sec !== this.lastTimeTickSec && sec > 0) {
      this.lastTimeTickSec = sec
      audio.playTimeTick()
    }
  }

  private emitHud(
    timeLeft = RUN_DURATION_SEC,
    trackStress = 0,
    tensionState = computeTension(timeLeft, trackStress, this.segments.length),
    reversing = isMovingReverse(this.car),
    drifting = isDrifting(this.car),
  ): void {
    const { tier, label } = getComboTier(this.score.combo)
    const now = performance.now()

    this.callbacks.onHudUpdate({
      timeLeft,
      score: Math.floor(this.score.score),
      combo: roundOneDecimal(this.score.combo),
      drifting,
      comboTier: tier,
      comboLabel: label,
      nearMissFlash: this.nearMissFlash,
      countdown: this.countdownSec > 0 ? Math.ceil(this.countdownSec) : null,
      boostFlash: this.boostFlash,
      driftMeter: this.car.driftAmount,
      speed: formatSpeedForHud(this.car.speed),
      lap: this.lap,
      bannerMessage: now < this.bannerUntil ? this.bannerMessage : null,
      trackStress,
      urgencyPhase: tensionState.phase,
      tension: tensionState.tension,
      reversing,
    })
  }

  private showBanner(message: string, durationSec = 3): void {
    this.bannerMessage = message
    this.bannerUntil = performance.now() + durationSec * 1000
  }

  private endRun(): void {
    this.running = false
    audio.stopDriftLoop()
    audio.playRunEnd()
    this.callbacks.onRunEnd({
      score: Math.floor(this.score.score),
      maxCombo: Math.round(this.score.maxCombo * 10) / 10,
      driftTimeSec: Math.round(this.score.driftTimeSec * 10) / 10,
      wallsHit: this.score.wallsHit,
      unstableHits: this.score.unstableHits,
      nearMisses: this.score.nearMisses,
      boostsCollected: this.score.boostsCollected,
      lapsCompleted: this.completedLaps,
    })
  }

  private buildBackground(): void {
    const grid = new Graphics()
    const extent = 900
    const step = 40

    for (let x = -extent; x <= extent; x += step) {
      grid.moveTo(x, -extent)
      grid.lineTo(x, extent)
    }
    for (let y = -extent; y <= extent; y += step) {
      grid.moveTo(-extent, y)
      grid.lineTo(extent, y)
    }
    grid.stroke({ width: 1, color: COLORS.grid, alpha: 0.35 })

    this.gridGraphic = grid
    this.bgLayer.addChild(grid)

    const ambient = new Graphics()
    ambient.circle(420, 290, 320).fill({ color: COLORS.trackEdge, alpha: 0.035 })
    ambient.circle(420, 290, 180).fill({ color: 0x0088cc, alpha: 0.025 })
    this.ambientGlow = ambient
    this.bgLayer.addChild(ambient)

    const tint = new Graphics()
    tint.rect(-extent, -extent, extent * 2, extent * 2).fill({ color: 0xff2244, alpha: 0 })
    this.tensionOverlay = tint
    this.bgLayer.addChild(tint)
  }

  private updateTensionVisuals(tension: number, now: number): void {
    if (this.gridGraphic) {
      this.gridGraphic.alpha = 0.55 + tension * 0.45
      this.gridGraphic.tint = tension > 0.2 ? 0xffdde8 : 0xffffff
    }

    if (this.tensionOverlay) {
      const pulse = 0.03 + Math.sin(now * 0.006) * 0.02 * tension
      this.tensionOverlay.alpha = tension * 0.22 + pulse
    }

    if (this.ambientGlow) {
      this.ambientGlow.alpha = 0.85 + tension * 0.35 + Math.sin(now * 0.002) * 0.08 * tension
      this.ambientGlow.tint = tension > 0.35 ? 0xffaac8 : 0xffffff
    }

    const glowTint = tension > 0.5 ? 0xff66aa : COLORS.carDrift
    this.carGlow.tint = glowTint
    this.carRing.tint = glowTint
  }

  private buildTrackGraphics(): void {
    this.trackLayers = createTrackLayers(this.segments)
    this.segmentRenderState = this.segments.map((s) => s.state)
    addTrackLayersToStage(this.trackLayer, this.trackLayers)
  }

  private rebuildTrackGraphics(): void {
    if (this.trackLayers) {
      destroyTrackLayers(this.trackLayers, this.trackLayer)
      this.trackLayers = null
    }
    if (this.startLine) {
      this.trackLayer.removeChild(this.startLine)
      this.startLine.destroy()
      this.startLine = null
    }
    this.buildTrackGraphics()
    this.buildStartLine()
  }

  private buildStartLine(): void {
    const spawn = getSpawnPoint()
    const line = new Graphics()
    drawStartLine(line, spawn.x, spawn.y, spawn.angle)
    this.startLine = line
    this.trackLayer.addChild(line)
  }

  private markSegmentDirty(index: number): void {
    this.segmentRenderState[index] = '' as SegmentStateKey
  }

  private updateTrackVisuals(now: number, tension: number): void {
    if (!this.trackLayers) return

    for (let i = 0; i < this.segments.length; i++) {
      const segment = this.segments[i]!
      const g = this.trackLayers.segmentOverlays[i]
      if (!g) continue

      const renderKey = `${segment.state}` as SegmentStateKey
      if (this.segmentRenderState[i] !== renderKey) {
        drawSegmentOverlay(g, segment)
        this.segmentRenderState[i] = renderKey
      }

      const flickerSpeed = 0.02 + tension * 0.035

      if (segment.state === 'worn') {
        const pulse = 0.55 + Math.sin(now * (0.008 + tension * 0.006) + i) * 0.45
        g.alpha = pulse
      } else if (segment.state === 'unstable') {
        g.alpha = 0.45 + Math.sin(now * flickerSpeed + i * 2) * 0.55
      } else if (segment.state === 'fresh') {
        g.alpha = 0
      } else {
        g.alpha = 0.85
      }
    }
  }

  private buildBoosts(): void {
    this.boosts = createBoosts(this.segments)
    addBoostsToStage(this.boostLayer, this.boosts)
  }

  private rebuildBoosts(): void {
    destroyBoosts(this.boosts, this.boostLayer)
    this.buildBoosts()
  }

  private buildCarGraphics(): void {
    this.carRing.clear()
    this.carRing.circle(0, 0, CAR.radius + 14).stroke({ width: 1.5, color: COLORS.carDrift, alpha: 0.25 })
    this.carLayer.addChild(this.carRing)

    this.carGlow.clear()
    this.carGlow.circle(0, 0, CAR.radius + 10).fill({ color: COLORS.carDrift, alpha: 0.12 })
    this.carGlow.circle(0, 0, CAR.radius + 4).fill({ color: COLORS.carDrift, alpha: 0.2 })
    this.carLayer.addChild(this.carGlow)

    this.carGraphic.clear()
    this.carGraphic
      .moveTo(CAR.radius + 5, 0)
      .lineTo(-CAR.radius * 0.2, -CAR.radius * 0.85)
      .lineTo(-CAR.radius * 0.85, -CAR.radius * 0.45)
      .lineTo(-CAR.radius, 0)
      .lineTo(-CAR.radius * 0.85, CAR.radius * 0.45)
      .lineTo(-CAR.radius * 0.2, CAR.radius * 0.85)
      .closePath()
      .fill({ color: COLORS.car })
    this.carGraphic
      .moveTo(CAR.radius + 2, 0)
      .lineTo(-CAR.radius * 0.3, 0)
      .stroke({ width: 2, color: COLORS.carDrift, alpha: 0.5 })
    this.carLayer.addChild(this.carGraphic)
  }

  private updateCarVisual(now = 0): void {
    const drifting = isDrifting(this.car)
    this.carGraphic.tint = drifting ? COLORS.carDrift : COLORS.car
    this.carGraphic.x = this.car.x
    this.carGraphic.y = this.car.y
    this.carGraphic.rotation = this.car.angle

    this.carGlow.x = this.car.x
    this.carGlow.y = this.car.y
    this.carGlow.alpha = 0.25 + this.car.driftAmount * 0.85
    this.carGlow.scale.set(1 + this.car.driftAmount * 0.7)

    this.carRing.x = this.car.x
    this.carRing.y = this.car.y
    this.carRing.alpha = 0.15 + this.car.driftAmount * 0.6
    this.carRing.rotation = -now * 0.001 * (0.5 + this.car.driftAmount)
  }

  private updateCamera(dt: number): void {
    const forwardX = Math.cos(this.car.angle)
    const forwardY = Math.sin(this.car.angle)
    const targetX = this.viewportW / 2 - this.car.x - forwardX * CAMERA.lookAhead
    const targetY = this.viewportH / 2 - this.car.y - forwardY * CAMERA.lookAhead
    const lerp = CAMERA.followLerp * dt

    this.cameraX += (targetX - this.cameraX) * lerp
    this.cameraY += (targetY - this.cameraY) * lerp

    const shakeX = (Math.random() - 0.5) * this.shake
    const shakeY = (Math.random() - 0.5) * this.shake
    this.camera.x = this.cameraX + shakeX
    this.camera.y = this.cameraY + shakeY
  }
}

type SegmentStateKey = 'fresh' | 'worn' | 'unstable' | 'gone' | ''
