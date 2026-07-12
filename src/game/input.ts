export interface InputState {
  throttle: number
  steer: number
  handbrake: boolean
}

export class InputManager {
  private keys = new Set<string>()
  private pauseRequested = false

  constructor() {
    window.addEventListener('keydown', this.onKeyDown)
    window.addEventListener('keyup', this.onKeyUp)
    window.addEventListener('blur', this.onBlur)
  }

  destroy(): void {
    window.removeEventListener('keydown', this.onKeyDown)
    window.removeEventListener('keyup', this.onKeyUp)
    window.removeEventListener('blur', this.onBlur)
  }

  private onKeyDown = (e: KeyboardEvent): void => {
    if (e.code === 'Escape') {
      this.pauseRequested = true
      return
    }
    this.keys.add(e.code)
  }

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code)
  }

  private onBlur = (): void => {
    this.keys.clear()
    this.pauseRequested = true
  }

  consumePauseRequest(): boolean {
    if (!this.pauseRequested) return false
    this.pauseRequested = false
    return true
  }

  getState(): InputState {
    const up = this.keys.has('ArrowUp') || this.keys.has('KeyW')
    const down = this.keys.has('ArrowDown') || this.keys.has('KeyS')
    const left = this.keys.has('ArrowLeft') || this.keys.has('KeyA')
    const right = this.keys.has('ArrowRight') || this.keys.has('KeyD')
    const handbrake = this.keys.has('Space')

    let steer = 0
    if (left) steer -= 1
    if (right) steer += 1

    let throttle = 0
    if (up) throttle += 1
    if (down) throttle -= 0.35

    return { throttle, steer, handbrake }
  }
}
