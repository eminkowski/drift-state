import type { CarState } from './types'
import { CAR, TRACK } from './constants'
import { getTrackLimit } from './track'

/**
 * Arcade car physics.
 *
 * `dt` is Pixi ticker delta (1.0 ≈ one frame at 60 FPS). Constants are tuned for that scale.
 */

export function createCar(x: number, y: number, angle = -Math.PI / 2): CarState {
  return {
    x,
    y,
    angle,
    speed: 0,
    velX: 0,
    velY: 0,
    driftAmount: 0,
    boostCapFrames: 0,
  }
}

export function updateCarPhysics(
  car: CarState,
  throttle: number,
  steer: number,
  handbrake: boolean,
  dt: number,
): void {
  const forwardX = Math.cos(car.angle)
  const forwardY = Math.sin(car.angle)

  // Throttle / brake (S or down arrow)
  if (throttle > 0) {
    car.velX += forwardX * CAR.accel * throttle * dt
    car.velY += forwardY * CAR.accel * throttle * dt
  } else if (throttle < 0) {
    const brakeStrength = CAR.brake * Math.abs(throttle)
    car.velX *= 1 - brakeStrength * dt
    car.velY *= 1 - brakeStrength * dt
  }

  let speed = Math.hypot(car.velX, car.velY)
  const canDrift = speed > CAR.minDriftSpeed
  const speedRatio = Math.min(1, speed / CAR.maxSpeed)
  const steerInput = Math.abs(steer)

  // Yaw: sharper at speed; handbrake adds turn-in
  if (steerInput > 0.001) {
    const turnMult = canDrift ? 0.9 + speedRatio * 0.5 : 0.78 + speedRatio * 0.22
    const handbrakeTurnBoost = handbrake && canDrift ? 1.25 : 1
    car.angle += steer * CAR.turnRate * turnMult * handbrakeTurnBoost * dt
  }

  // Recompute heading after yaw
  const fwdX = Math.cos(car.angle)
  const fwdY = Math.sin(car.angle)
  const rightX2 = -fwdY
  const rightY2 = fwdX

  const fwdVel = car.velX * fwdX + car.velY * fwdY
  const latVel = car.velX * rightX2 + car.velY * rightY2

  // Drift meter: slip angle + intentional corner/handbrake input
  const slipRatio = canDrift ? Math.abs(latVel) / (speed + 0.001) : 0
  const cornerDrift = canDrift && steerInput > 0.22 ? steerInput * (0.35 + speedRatio * 0.35) : 0
  const handbrakeDrift = handbrake && canDrift ? 0.28 + steerInput * 0.25 : 0
  const driftTarget = canDrift ? Math.min(1, Math.max(slipRatio, cornerDrift, handbrakeDrift)) : 0

  const coasting = steerInput < 0.12 && !handbrake
  const driftRate = coasting ? CAR.driftFalloff : handbrake ? 0.26 : 0.2
  car.driftAmount += (driftTarget - car.driftAmount) * driftRate * dt

  // Grip pulls velocity toward current heading (preserves forward speed, kills side slip)
  let grip = CAR.gripRecovery + (CAR.driftGripRecovery - CAR.gripRecovery) * car.driftAmount
  if (handbrake && canDrift) {
    grip *= CAR.handbrakeGripMultiplier
  }

  const targetVelX = fwdX * fwdVel
  const targetVelY = fwdY * fwdVel
  car.velX += (targetVelX - car.velX) * grip * dt
  car.velY += (targetVelY - car.velY) * grip * dt

  speed = Math.hypot(car.velX, car.velY)

  // Lateral push: slide into the turn
  if (canDrift && steerInput > 0.08) {
    const handbrakeBoost = handbrake ? 1.55 : 1
    const driftPush =
      steer *
      speed *
      CAR.driftLateralForce *
      handbrakeBoost *
      (0.45 + car.driftAmount * 0.55) *
      dt
    car.velX += rightX2 * driftPush
    car.velY += rightY2 * driftPush
  }

  // Handbrake: light drag, not a full stop
  if (handbrake && canDrift) {
    car.velX *= 1 - CAR.handbrakeDrag * dt
    car.velY *= 1 - CAR.handbrakeDrag * dt
  }

  car.velX *= CAR.friction ** dt
  car.velY *= CAR.friction ** dt

  car.speed = Math.hypot(car.velX, car.velY)

  if (car.boostCapFrames > 0) {
    car.boostCapFrames = Math.max(0, car.boostCapFrames - dt)
  }

  const maxSpeed = car.boostCapFrames > 0 ? CAR.boostMaxSpeed : CAR.maxSpeed
  if (car.speed > maxSpeed) {
    const scale = maxSpeed / car.speed
    car.velX *= scale
    car.velY *= scale
    car.speed = maxSpeed
  }

  car.x += car.velX * dt
  car.y += car.velY * dt
}

export function getForwardSpeed(car: CarState): number {
  const forwardX = Math.cos(car.angle)
  const forwardY = Math.sin(car.angle)
  return car.velX * forwardX + car.velY * forwardY
}

export function isMovingReverse(car: CarState): boolean {
  return getForwardSpeed(car) < -CAR.reverseSpeedThreshold
}

export function applyBoostImpulse(car: CarState): void {
  const forwardX = Math.cos(car.angle)
  const forwardY = Math.sin(car.angle)
  car.velX += forwardX * CAR.boostImpulse
  car.velY += forwardY * CAR.boostImpulse
  car.speed = Math.hypot(car.velX, car.velY)
  car.driftAmount = Math.min(1, car.driftAmount + 0.35)
  car.boostCapFrames = CAR.boostCapFrames
}

export function pushCarOntoTrack(
  car: CarState,
  normalX: number,
  normalY: number,
  distance: number,
  trackHalfWidth: number,
  carRadius = CAR.radius,
): void {
  const trackLimit = getTrackLimit(trackHalfWidth, carRadius, TRACK.physicsRadiusInset)
  const overflow = distance - trackLimit
  if (overflow <= 0) return
  car.x -= normalX * overflow * TRACK.pushCorrection
  car.y -= normalY * overflow * TRACK.pushCorrection
}

export function applyWallBounce(car: CarState, normalX: number, normalY: number): void {
  const dot = car.velX * normalX + car.velY * normalY
  if (dot > 0) return

  car.velX -= (1 + CAR.wallBounceDamping) * dot * normalX
  car.velY -= (1 + CAR.wallBounceDamping) * dot * normalY
  car.velX *= CAR.wallSpeedLoss
  car.velY *= CAR.wallSpeedLoss
  car.speed = Math.hypot(car.velX, car.velY)
  car.driftAmount *= 0.3
  car.boostCapFrames = 0
}

export function applyTractionLoss(car: CarState): void {
  const angle = Math.atan2(car.velY, car.velX)
  const speed = car.speed * 0.72
  car.velX = Math.cos(angle + (Math.random() - 0.5) * 0.6) * speed
  car.velY = Math.sin(angle + (Math.random() - 0.5) * 0.6) * speed
  car.speed = Math.hypot(car.velX, car.velY)
  car.driftAmount = Math.min(1, car.driftAmount + 0.35)
  car.boostCapFrames = 0
}
