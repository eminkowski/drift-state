export const RUN_DURATION_SEC = 75
export const COUNTDOWN_SEC = 3

/** Drift scoring/combo kicks in above this drift amount (0–1). */
export const DRIFT_SCORE_THRESHOLD = 0.28

export const CAR = {
  radius: 10,
  maxSpeed: 15,
  boostMaxSpeed: 18,
  accel: 0.58,
  brake: 0.55,
  friction: 0.989,
  turnRate: 0.072,
  gripRecovery: 0.12,
  driftGripRecovery: 0.014,
  driftLateralForce: 0.078,
  handbrakeGripMultiplier: 0.48,
  handbrakeDrag: 0.1,
  driftFalloff: 0.34,
  boostCapFrames: 50,
  minDriftSpeed: 2,
  reverseSpeedThreshold: 2,
  reverseComboDecay: 0.04,
  wallBounceDamping: 0.28,
  wallSpeedLoss: 0.62,
  boostImpulse: 4.5,
} as const

export const CAMERA = {
  followLerp: 0.14,
  lookAhead: 28,
} as const

export const SCORING = {
  driftBasePerFrame: 2.5,
  comboRampPerFrame: 0.02,
  maxCombo: 8,
  wallComboPenalty: true,
  survivalPerSecond: 5,
  nearMissBonus: 120,
  boostBonus: 80,
} as const

export const NEAR_MISS = {
  edgeRatio: 0.76,
  cooldownFrames: 45,
} as const

export const COOLDOWNS = {
  wall: 14,
  unstable: 22,
  reverseSound: 90,
} as const

export const FEEDBACK = {
  shakeWall: 10,
  shakeUnstable: 7,
  shakeBoost: 4,
  speedDisplayMultiplier: 10,
} as const

export const BOOST = {
  radius: 18,
  segmentIndices: [2, 5, 8] as const,
} as const

export const DECAY = {
  passesToWorn: 4,
  wornDurationMs: 2800,
  passesToUnstable: 3,
  unstableComboReset: true,
} as const

export const COLORS = {
  background: 0x070b14,
  grid: 0x0f1a28,
  trackFresh: 0x1a3a5c,
  trackEdge: 0x00e5ff,
  trackWorn: 0x3d7a99,
  trackUnstable: 0xff3366,
  trackGone: 0x0d1520,
  car: 0xffffff,
  carDrift: 0x00e5ff,
  trail: 0x00e5ff,
  boost: 0xffee00,
  particle: 0x66ffff,
  nearMiss: 0xffaa00,
} as const

export const TRACK = {
  halfWidth: 78,
  /** Used for on-track / near-miss queries. */
  collisionRadiusInset: 0.85,
  /** Used for wall push correction. */
  physicsRadiusInset: 0.9,
  pushCorrection: 0.85,
} as const

/** @deprecated Prefer TRACK.halfWidth */
export const TRACK_HALF_WIDTH = TRACK.halfWidth

export const COMBO_TIERS = [
  { min: 1, label: '×1' },
  { min: 2.5, label: 'NICE' },
  { min: 4, label: 'SICK' },
  { min: 6, label: 'INSANE' },
] as const
