export type Motion = {
  x: number, y: number, z: number
  vx: number, vy: number, vz: number
}

type Axis = 'x' | 'y' | 'z'
const velocity = { x: 'vx', y: 'vy', z: 'vz' } as const
const sight = 0.14
const spacing = 0.055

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
  const repulsion = axis === 'z' ? 9 : 42
  return (1.5 * cohesion + 2.4 * alignment) / Math.max(1, count) + repulsion * separation
}

// 무리가 돌과 유목 사이를 탐색할 때 개체별로 작은 방향 변화를 더한다.
export function explore(self: Motion, axis: Axis, time: number, phase: number) {
  const heading = 0.54 * time + 0.3 * Math.sin(0.87 * time)
  switch (axis) {
    case 'x':
      return 3 * (0.14 * Math.sin(heading) + 0.1 * Math.sin(0.45 * time + phase) - self.x) - 3 * self.vx
    case 'y':
      return 9 * (0.218 + 0.025 * Math.sin(0.57 * time) + 0.009 * Math.sin(0.78 * time + phase) - self.y) - 7 * self.vy
    case 'z': {
      const depth = 0.067 + 0.038 * Math.cos(heading - 0.45) + 0.01 * Math.cos(time + phase)
      const foreground = 0.12 - 0.8 * Math.max(0, self.y - 0.17)
      return 40 * (Math.max(depth, foreground) - self.z) - 10 * self.vz
    }
  }
}
