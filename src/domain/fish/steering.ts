export type Motion = {
  x: number, y: number, z: number
  vx: number, vy: number, vz: number
}

type Axis = 'x' | 'y' | 'z'
const velocity = { x: 'vx', y: 'vy', z: 'vz' } as const
const sight = 0.14
const spacing = 0.06

// 거리와 이웃은 3차원에서 정하고, 가속도(m/s²)는 축별로 계산한다.
export function flock(group: readonly Motion[], index: number, axis: Axis) {
  const self = group[index]
  const speed = velocity[axis]
  let cohesion = 0
  let alignment = 0
  let separation = 0
  let count = 0
  for (let j = 0; j < group.length; j++) {
    if (j === index) continue
    const other = group[j]
    const dx = other.x - self.x
    const dy = other.y - self.y
    const dz = other.z - self.z
    const distance = Math.sqrt(dx * dx + dy * dy + dz * dz)
    if (distance >= sight) continue
    const offset = other[axis] - self[axis]
    cohesion += offset
    alignment += other[speed] - self[speed]
    count++
    if (distance < spacing) {
      // 완전히 겹쳐도 두 개체가 서로 반대로 밀리도록 고정된 개체 순서를 쓴다.
      const toward = distance > 0 ? offset / distance : axis === 'x' ? Math.sign(j - index) : 0
      separation -= toward * (spacing - distance)
    }
  }
  const repulsion = axis === 'z' ? 20 : 50
  return (1.5 * cohesion + 2.4 * alignment) / Math.max(1, count) + repulsion * separation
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

export function explore(self: Motion, axis: Axis, time: number, phase: number, school: number) {
  // 개체마다 탐색 속도와 잠시 느려지는 시점을 달리한다.
  const roam = (0.45 + 0.08 * Math.sin(phase)) * time + phase + 0.76 * Math.sin(0.55 * time + phase)
  switch (axis) {
    case 'x': {
      const center = 0.06 * Math.sin(0.46 * time + Math.sin(0.4 * time))
      return 3 * (center + 0.135 * Math.sin(school) + 0.1 * Math.sin(roam) - self.x) - 3 * self.vx
    }
    case 'y':
      return 9 * (0.22 + 0.025 * Math.sin(0.75 * school) + 0.012 * Math.sin(0.78 * time + phase) - self.y) - 7 * self.vy
    case 'z': {
      // 낮은 수역에서는 수초 앞에 머물되, 선회할 때 앞뒤로 움직일 여유를 둔다.
      const foreground = 0.12 - 0.8 * Math.max(0, self.y - 0.17)
      const depth = foreground + (0.123 - foreground) * (0.5 + 0.29 * Math.cos(school) + 0.21 * Math.cos(roam))
      return 40 * (depth - self.z) - 10 * self.vz
    }
  }
}
