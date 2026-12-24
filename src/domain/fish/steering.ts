import type { FishModel } from '../tank/catalog'
import type { Terrain } from '../tank/terrain'
import { fishRadius, swimHz, type Sphere } from './avoidance'

export type Motion = {
  x: number, y: number, z: number
  vx: number, vy: number, vz: number
}

type Swimmer = {
  previous: Motion
  phase: number
  species: Pick<FishModel, 'id' | 'level' | 'schooling'>
}

type Axis = 'x' | 'y' | 'z'
const velocity = { x: 'vx', y: 'vy', z: 'vz' } as const
const sight = 0.14
const spacing = 0.06
const maxAcceleration = 0.24

// 거리와 이웃은 3차원에서 정하고, 가속도(m/s²)는 축별로 계산한다.
export function flock(group: readonly Swimmer[], index: number, axis: Axis) {
  const { previous: self, species } = group[index]
  const speed = velocity[axis]
  let cohesion = 0
  let alignment = 0
  let separation = 0
  let count = 0
  for (let j = 0; j < group.length; j++) {
    if (j === index) continue
    const other = group[j].previous
    const dx = other.x - self.x
    const dy = other.y - self.y
    const dz = other.z - self.z
    const distance = Math.sqrt(dx * dx + dy * dy + dz * dz)
    if (distance >= sight) continue
    const offset = other[axis] - self[axis]
    if (species.id === group[j].species.id) {
      cohesion += offset
      alignment += other[speed] - self[speed]
      count++
    }
    // 방향을 덜 맞추는 쌍은 서로 다가오는 속도에 따라 최대 0.25초 앞서 간격을 벌린다.
    const independent = 1 - Math.min(species.schooling, group[j].species.schooling)
    const closing = independent > 0 && distance > 0
      ? ((self.vx - other.vx) * dx + (self.vy - other.vy) * dy + (self.vz - other.vz) * dz) / distance
      : 0
    const range = spacing + independent * (0.25 * Math.max(0, closing))
    if (distance < range) {
      // 완전히 겹쳐도 두 개체가 서로 반대로 밀리도록 고정된 개체 순서를 쓴다.
      const toward = distance > 0 ? offset / distance : axis === 'x' ? Math.sign(j - index) : 0
      separation -= toward * (range - distance) * (1 + 0.5 * independent)
    }
  }
  const repulsion = axis === 'z' ? 20 : 50
  return species.schooling * (1.5 * cohesion + 2.4 * alignment) / Math.max(1, count) + repulsion * separation
}

type MovingFish = Swimmer & {
  current: Motion
  anchor: Pick<Motion, 'x' | 'y' | 'z'> & { ticks: number }
}

export function steer(
  group: readonly MovingFish[], index: number, time: number, school: number, terrain: Terrain, obstacles: readonly Sphere[],
) {
  const fish = group[index]
  const { previous: p, current: c, anchor } = fish
  if ((p.x - anchor.x) ** 2 + (p.y - anchor.y) ** 2 + (p.z - anchor.z) ** 2 >= 0.005 ** 2) {
    anchor.x = p.x
    anchor.y = p.y
    anchor.z = p.z
    anchor.ticks = 0
  }

  let ax, ay, az
  if (anchor.ticks++ >= 4 * swimHz) {
    // 5mm 안에서 4초간 머무르면 잠시 무리와 탐색 목표를 벗어나 위로 선회한다.
    const angle = 2.5 * time + fish.phase
    ax = Math.cos(angle)
    ay = 0.35
    az = Math.sin(angle)
  } else {
    ax = flock(group, index, 'x') + explore(fish, 'x', time, school, terrain, obstacles)
    ay = flock(group, index, 'y') + explore(fish, 'y', time, school, terrain, obstacles)
    az = flock(group, index, 'z') + explore(fish, 'z', time, school, terrain, obstacles)
  }
  const dt = maxAcceleration / Math.max(maxAcceleration, Math.hypot(ax, ay, az)) / swimHz
  c.vx = p.vx + ax * dt
  c.vz = p.vz + az * dt
  // 수평으로 감속해 돌아설 때 수직으로 곤두서지 않도록 한다.
  const rise = 0.45 * Math.hypot(c.vx, c.vz)
  c.vy = Math.max(-rise, Math.min(rise, p.vy + ay * dt))
}

function phaseOffset(seed: number, index: number) {
  if (index === 0) return 0
  const noise = Math.sin(seed + index * 12.9898) * 43758.5453
  return 2 * (noise - Math.floor(noise)) - 1
}

// 6초마다 새 목표 위상으로 부드럽게 이어 무리가 한쪽을 더 둘러보거나 일찍 돌아선다.
export function schoolPhase(time: number, seed: number) {
  const segment = Math.floor(time / 6)
  const t = time / 6 - segment
  const start = phaseOffset(seed, segment)
  const end = phaseOffset(seed, segment + 1)
  return 0.56 * time + 2.3 * (start + (end - start) * t * t * (3 - 2 * t))
}

export function explore(
  fish: Swimmer, axis: Axis, time: number, school: number, terrain: Terrain, obstacles: readonly Sphere[],
) {
  const { previous: self, phase, species } = fish
  const { bounds } = terrain
  if (species.level === 'bottom') {
    // 긴 횡단 중에도 짧게 앞뒤와 좌우를 훑어 돌 앞에서 계속 같은 방향으로 밀지 않는다.
    const search = (0.5 + 0.07 * Math.sin(phase)) * time + phase
    switch (axis) {
      case 'x':
        return 3 * (0.55 * bounds.right * Math.sin(search) + 0.075 * Math.sin(1.9 * time + phase) - self.x) - 4 * self.vx
      case 'y': {
        const above = 0.032 + 0.006 * Math.sin(2.1 * time + phase)
        let target = terrain.heightAt(self.x, self.z) + above
        // 몸 아래 돌과의 여유가 5mm 미만이면 지면 대신 돌 위로 유도한다.
        const clearance = fishRadius + 0.005
        for (const o of obstacles) {
          if (o.y > self.y) continue
          const gap = Math.sqrt((o.x - self.x) ** 2 + (o.y - self.y) ** 2 + (o.z - self.z) ** 2) - o.radius
          if (gap < clearance) target = Math.max(target, self.y + 3 * (clearance - gap))
        }
        return 20 * (target - self.y) - 8 * self.vy
      }
      case 'z':
        return 16 * (bounds.front * (0.6 + 0.3 * Math.cos(1.5 * time + search)) - self.z) - 8 * self.vz
    }
  }
  const course = school + (1 - species.schooling) * (phase + 0.26 * time * Math.cos(phase))
  // 개체마다 탐색 속도와 잠시 느려지는 시점을 달리한다.
  const roam = (0.45 + 0.08 * Math.sin(phase)) * time + phase + 0.76 * Math.sin(0.55 * time + phase)
  switch (axis) {
    case 'x': {
      const center = 0.06 * Math.sin(0.46 * time + Math.sin(0.4 * time))
      return 3 * (center + 0.135 * Math.sin(course) + 0.1 * Math.sin(roam) - self.x) - 3 * self.vx
    }
    case 'y':
      return 9 * (bounds.surface * species.level + 0.025 * Math.sin(0.75 * course)
        + 0.012 * Math.sin(0.78 * time + phase) - self.y) - 7 * self.vy
    case 'z': {
      // 낮은 수역에서는 수초 앞에 머물되, 선회할 때 앞뒤로 움직일 여유를 둔다.
      const foreground = 0.12 - 0.8 * Math.max(0, self.y - 0.17)
      const depth = foreground + (0.123 - foreground) * (0.5 + 0.29 * Math.cos(course) + 0.21 * Math.cos(roam))
      return 40 * (depth - self.z) - 10 * self.vz
    }
  }
}
