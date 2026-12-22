import type { Fish } from '../contracts/generated/save-v1'
import { createFishMover, swimHz as hz, type Sphere } from '../domain/fish/avoidance'
import { explore, flock, schoolPhase } from '../domain/fish/steering'
import { advancePose, limitSlip } from '../domain/fish/swim'
import type { Terrain } from '../domain/tank/terrain'

const maxAcceleration = 0.24
const poseKeys = ['x', 'y', 'z', 'yaw', 'pitch', 'phase', 'amplitude', 'bend'] as const

export function createSwimPreview(
  seed: number, terrain: Terrain, obstacles: readonly Sphere[], residents: readonly Fish[], isEditing: () => boolean,
) {
  let move = createFishMover(terrain, obstacles)
  const fish = residents.map(({ id }, i) => {
    const phase = 2 * Math.PI * ((seed * 0.137 + i * 0.618) % 1)
    const previous = {
      x: (i % 4 - 1.5) * 0.061 + 0.014 * Math.cos(phase),
      y: 0.19 + Math.floor(i / 4) * 0.045 + 0.011 * Math.sin(phase),
      z: 0.112 + 0.011 * Math.sin(phase),
      vx: 0.055, vy: 0, vz: 0,
      yaw: 0, pitch: 0, phase, amplitude: 0.002, bend: 0,
    }
    move(previous, 0)
    return { id, previous, current: { ...previous }, phase }
  })
  const snapshot = fish.map(item => item.previous)
  let tick = 0
  let remainder = 0

  function applyLayout(terrain: Terrain, obstacles: readonly Sphere[]) {
    const next = createFishMover(terrain, obstacles)
    const changes = []
    for (const { previous, current } of fish) {
      const a = { ...previous }
      const b = { ...current }
      if (!next(a, 0) || !next(b, 0)) return false
      if (a.x === previous.x && a.y === previous.y && a.z === previous.z &&
          b.x === current.x && b.y === current.y && b.z === current.z) continue
      changes.push({ previous, current, x: b.x, y: b.y, z: b.z })
    }
    // 새 장애물을 가로질러 보간하지 않도록 두 버퍼의 위치만 함께 바꾼다.
    for (const { previous, current, x, y, z } of changes) {
      Object.assign(previous, { x, y, z })
      Object.assign(current, { x, y, z })
    }
    move = next
    return true
  }

  function step() {
    // 모든 개체가 같은 틱의 이웃을 보도록 먼저 버퍼를 복사한다.
    for (const item of fish) Object.assign(item.previous, item.current)
    const time = tick / hz
    const school = schoolPhase(time, seed)
    for (let i = 0; i < fish.length; i++) {
      const { previous: p, current: c, phase } = fish[i]
      const ax = flock(snapshot, i, 'x') + explore(p, 'x', time, phase, school)
      const ay = flock(snapshot, i, 'y') + explore(p, 'y', time, phase, school)
      const az = flock(snapshot, i, 'z') + explore(p, 'z', time, phase, school)
      const dt = maxAcceleration / Math.max(maxAcceleration, Math.hypot(ax, ay, az)) / hz
      c.vx = p.vx + ax * dt
      c.vz = p.vz + az * dt
      // 수평으로 감속해 돌아설 때 수직으로 곤두서지 않도록 한다.
      const rise = 0.45 * Math.hypot(c.vx, c.vz)
      c.vy = Math.max(-rise, Math.min(rise, p.vy + ay * dt))
      limitSlip(p, c)
      move(c, 1 / hz)
      advancePose(c, c.vx, c.vy, c.vz, 1 / hz)
    }
    tick++
  }

  function advance(ms: number) {
    if (isEditing() || !fish.length || !Number.isFinite(ms) || ms <= 0) return
    remainder += Math.min(ms, 100) * hz
    while (remainder >= 1000) {
      step()
      remainder -= 1000
    }
  }

  function resetAccumulator() {
    if (remainder === 0) return
    // 마지막 화면의 자세를 새 보간 시작점으로 삼고 다음 틱 계산에 쓰는 current는 유지한다.
    const alpha = remainder / 1000
    for (const { previous, current } of fish) {
      for (const key of poseKeys) previous[key] += (current[key] - previous[key]) * alpha
    }
    remainder = 0
  }

  return { fish, advance, resetAccumulator, applyLayout, get tick() { return tick }, get alpha() { return remainder / 1000 } }
}

export type SwimPreview = Omit<ReturnType<typeof createSwimPreview>, 'applyLayout'>
