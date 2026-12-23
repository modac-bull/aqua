import type { Fish } from '../contracts/generated/save-v1'
import { createFishMover, fishRadius, swimHz as hz, type Sphere } from '../domain/fish/avoidance'
import { maxFishCount } from '../domain/fish/residents'
import { explore, flock, schoolPhase } from '../domain/fish/steering'
import { advancePose, initialSwimPose, limitSlip } from '../domain/fish/swim'
import type { Terrain } from '../domain/tank/terrain'

const maxAcceleration = 0.24
const poseKeys = ['x', 'y', 'z', 'yaw', 'pitch', 'phase', 'amplitude', 'bend'] as const

export function createSwimPreview(
  seed: number, terrain: Terrain, obstacles: readonly Sphere[], residents: readonly Fish[], isEditing: () => boolean,
) {
  let move = createFishMover(terrain, obstacles)
  // 초안과 이력에 남은 같은 개체는 삭제 전의 두 보간 위치를 그대로 쓴다.
  const motions = new WeakMap<Fish, ReturnType<typeof spawn>>()
  function spawn(fish: Fish, place: typeof move) {
    const { id } = fish
    const previous = {
      ...initialSwimPose(seed, id, terrain.bounds),
      vx: 0.055, vy: 0, vz: 0,
      yaw: 0, pitch: 0, amplitude: 0.002, bend: 0,
    }
    if (!place(previous, 0)) throw new RangeError('물고기가 헤엄칠 수 있는 공간이 없습니다.')
    const motion = { id, previous, current: { ...previous }, phase: previous.phase }
    motions.set(fish, motion)
    return motion
  }
  let fish = residents.map(item => spawn(item, move))
  let preview: typeof fish | undefined
  let snapshot = fish.map(item => item.previous)
  let tick = 0
  let remainder = 0

  function previewFish(residents: readonly Fish[], terrain: Terrain, obstacles: readonly Sphere[]) {
    let place: typeof move | undefined
    preview = residents.map(item => motions.get(item) ?? spawn(item, place ??= createFishMover(terrain, obstacles)))
  }

  function applyLayout(terrain: Terrain, obstacles: readonly Sphere[]) {
    const next = createFishMover(terrain, obstacles)
    const changes = []
    for (const { previous, current } of preview ?? fish) {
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
    if (preview) {
      fish = preview
      preview = undefined
      snapshot = fish.map(item => item.previous)
    }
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

  return {
    advance, resetAccumulator, applyLayout, previewFish, capacity: maxFishCount, radius: fishRadius,
    cancelPreview() { preview = undefined },
    get fish() { return preview ?? fish },
    get hasSchool() { return fish.length > 0 || preview !== undefined },
    get tick() { return tick },
    get alpha() { return remainder / 1000 },
  }
}

export type SwimPreview = Omit<ReturnType<typeof createSwimPreview>, 'applyLayout' | 'previewFish' | 'cancelPreview'>
