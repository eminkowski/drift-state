let audioContext: AudioContext | null = null
let muted = false
let driftOsc: OscillatorNode | null = null
let driftGain: GainNode | null = null

function getContext(): AudioContext | null {
  if (muted) return null
  if (!audioContext) {
    audioContext = new AudioContext()
  }
  if (audioContext.state === 'suspended') {
    void audioContext.resume()
  }
  return audioContext
}

function playTone(
  frequency: number,
  duration: number,
  type: OscillatorType = 'sine',
  volume = 0.08,
  ramp = true,
): void {
  const ctx = getContext()
  if (!ctx) return

  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = type
  osc.frequency.value = frequency
  gain.gain.value = volume
  osc.connect(gain)
  gain.connect(ctx.destination)
  osc.start()

  if (ramp) {
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration)
  }
  osc.stop(ctx.currentTime + duration)
}

export function setAudioMuted(value: boolean): void {
  muted = value
  if (muted) {
    stopDriftLoop()
  }
}

export function unlockAudio(): void {
  getContext()
}

export function playCountdown(beep: number): void {
  playTone(220 + beep * 80, 0.12, 'square', 0.06)
}

export function playGo(): void {
  playTone(520, 0.2, 'square', 0.08)
}

export function playWallHit(): void {
  playTone(90, 0.18, 'sawtooth', 0.1, true)
  playTone(55, 0.25, 'square', 0.05, true)
}

export function playUnstable(): void {
  playTone(180, 0.15, 'sawtooth', 0.07)
  playTone(140, 0.2, 'triangle', 0.05)
}

export function playNearMiss(): void {
  playTone(440, 0.08, 'sine', 0.05)
  playTone(660, 0.1, 'sine', 0.04)
}

export function playBoost(): void {
  playTone(330, 0.1, 'square', 0.06)
  playTone(550, 0.15, 'square', 0.05)
  playTone(880, 0.2, 'sine', 0.04)
}

export function playComboTier(tier: number): void {
  const base = 280 + tier * 90
  playTone(base, 0.12, 'square', 0.05)
  playTone(base * 1.5, 0.18, 'sine', 0.04)
}

export function playFinalStretch(): void {
  playTone(330, 0.08, 'square', 0.05)
  playTone(440, 0.14, 'sine', 0.04)
}

export function playLastSeconds(): void {
  playTone(520, 0.06, 'square', 0.045)
}

export function playTimeTick(): void {
  playTone(280, 0.05, 'sine', 0.035)
}

export function playReverseWarning(): void {
  playTone(160, 0.12, 'sawtooth', 0.045)
  playTone(110, 0.18, 'triangle', 0.035)
}

export function playRunEnd(): void {
  playTone(392, 0.25, 'sine', 0.06)
  playTone(294, 0.35, 'sine', 0.05)
}

export function startDriftLoop(intensity: number): void {
  const ctx = getContext()
  if (!ctx || driftOsc) return

  driftOsc = ctx.createOscillator()
  driftGain = ctx.createGain()
  driftOsc.type = 'triangle'
  driftOsc.frequency.value = 80 + intensity * 60
  driftGain.gain.value = 0.015 + intensity * 0.02
  driftOsc.connect(driftGain)
  driftGain.connect(ctx.destination)
  driftOsc.start()
}

export function updateDriftLoop(intensity: number): void {
  if (!driftOsc || !driftGain || !audioContext) return
  driftOsc.frequency.setTargetAtTime(80 + intensity * 100, audioContext.currentTime, 0.05)
  driftGain.gain.setTargetAtTime(0.01 + intensity * 0.03, audioContext.currentTime, 0.05)
}

export function stopDriftLoop(): void {
  if (driftOsc) {
    driftOsc.stop()
    driftOsc.disconnect()
    driftOsc = null
  }
  if (driftGain) {
    driftGain.disconnect()
    driftGain = null
  }
}
