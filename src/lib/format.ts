import { FEEDBACK } from '../game/constants'

export function formatOneDecimal(value: number): string {
  return value.toFixed(1)
}

export function formatCombo(value: number): string {
  return `×${formatOneDecimal(value)}`
}

export function formatSpeedForHud(speed: number): number {
  return Math.round(speed * FEEDBACK.speedDisplayMultiplier)
}

export function roundOneDecimal(value: number): number {
  return Math.round(value * 10) / 10
}
