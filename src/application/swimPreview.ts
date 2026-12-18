import { advancePose, type SwimPose } from '../domain/fish/swim'

const hz = 30
const tau = 2 * Math.PI

// P-010의 개별 유영 시험 경로. 각 개체는 다른 개체의 위치를 읽지 않는다.
const starts = [3.38, -0.94, 2.36, 0.08, -0.48, 4.22, 0.48, -0.13, 2.85, -0.58]
type Frame = SwimPose & { x: number, y: number, z: number }

function position(frame: Frame, i: number, t: number) {
  const angle = starts[i] + t * (0.36 + 0.04 * (i % 3)) + 0.12 * Math.sin(1.4 * t + i)
  frame.x = (0.158 + 0.019 * (i % 4)) * Math.sin(angle)
  frame.y = 0.19 + i * 0.011 + 0.008 * Math.sin(t * 0.84 + i * 0.5)
  frame.z = 0.11 + 0.032 * Math.cos(angle)
}

export function createSwimPreview(seed: number) {
  const fish = starts.map((_, i) => {
    const previous = {
      x: 0, y: 0, z: 0, yaw: 0, pitch: 0, phase: tau * ((seed * 0.137 + i * 0.618) % 1),
      amplitude: 0.002, bend: 0,
    }
    position(previous, i, 0)
    const current = { ...previous }
    position(current, i, 1 / hz)
    const dx = current.x - previous.x
    const dz = current.z - previous.z
    previous.yaw = Math.atan2(-dz, dx)
    previous.pitch = Math.atan2(current.y - previous.y, Math.hypot(dx, dz))
    Object.assign(current, previous)
    return { previous, current }
  })

  let tick = 0
  let remainder = 0
  function step() {
    tick++
    for (let i = 0; i < fish.length; i++) {
      const { previous, current } = fish[i]
      Object.assign(previous, current)
      position(current, i, tick / hz)
      advancePose(current, (current.x - previous.x) * hz, (current.y - previous.y) * hz,
        (current.z - previous.z) * hz, 1 / hz)
    }
  }
  step()

  function advance(ms: number) {
    if (!Number.isFinite(ms) || ms <= 0) return
    remainder += Math.min(ms, 100) * hz
    while (remainder >= 1000) {
      step()
      remainder -= 1000
    }
  }
  return { fish, advance, get alpha() { return remainder / 1000 } }
}

export type SwimPreview = ReturnType<typeof createSwimPreview>
