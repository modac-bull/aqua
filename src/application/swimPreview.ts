import { createFishMover, swimHz as hz, type Sphere } from '../domain/fish/avoidance'
import { explore, flock } from '../domain/fish/steering'
import { advancePose } from '../domain/fish/swim'
import type { Terrain } from '../domain/tank/terrain'

const maxAcceleration = 0.24

export function createSwimPreview(seed: number, terrain: Terrain, obstacles: readonly Sphere[]) {
  const move = createFishMover(terrain, obstacles)
  const fish = Array.from({ length: 10 }, (_, i) => {
    const phase = 2 * Math.PI * ((seed * 0.137 + i * 0.618) % 1)
    const previous = {
      x: (i % 4 - 1.5) * 0.061 + 0.014 * Math.cos(phase),
      y: 0.19 + Math.floor(i / 4) * 0.045 + 0.011 * Math.sin(phase),
      z: 0.112 + 0.011 * Math.sin(phase),
      vx: 0.055, vy: 0, vz: 0,
      yaw: 0, pitch: 0, phase, amplitude: 0.002, bend: 0,
    }
    move(previous, 0)
    return { previous, current: { ...previous }, phase }
  })
  const snapshot = fish.map(item => item.previous)
  let tick = 0
  let remainder = 0

  function step() {
    // 모든 개체가 같은 틱의 이웃을 보도록 먼저 버퍼를 복사한다.
    for (const item of fish) Object.assign(item.previous, item.current)
    const time = tick / hz
    for (let i = 0; i < fish.length; i++) {
      const { previous: p, current: c, phase } = fish[i]
      const ax = flock(snapshot, i, 'x') + explore(p, 'x', time, phase)
      const ay = flock(snapshot, i, 'y') + explore(p, 'y', time, phase)
      const az = flock(snapshot, i, 'z') + explore(p, 'z', time, phase)
      const dt = maxAcceleration / Math.max(maxAcceleration, Math.hypot(ax, ay, az)) / hz
      c.vx = p.vx + ax * dt
      c.vz = p.vz + az * dt
      // 수평으로 감속해 돌아설 때 수직으로 곤두서지 않도록 한다.
      const rise = 0.45 * Math.hypot(c.vx, c.vz)
      c.vy = Math.max(-rise, Math.min(rise, p.vy + ay * dt))
      move(c, 1 / hz)
      advancePose(c, c.vx, c.vy, c.vz, 1 / hz)
    }
    tick++
  }

  function advance(ms: number) {
    if (!Number.isFinite(ms) || ms <= 0) return
    remainder += Math.min(ms, 100) * hz
    while (remainder >= 1000) {
      step()
      remainder -= 1000
    }
  }
  return { fish, advance, get tick() { return tick }, get alpha() { return remainder / 1000 } }
}

export type SwimPreview = ReturnType<typeof createSwimPreview>
