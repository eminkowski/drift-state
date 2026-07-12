/** Pixi ticker delta where 1.0 ≈ one frame at 60 FPS. */
export const FRAME_SEC = 1 / 60

export function dtToSec(dt: number): number {
  return dt * FRAME_SEC
}
