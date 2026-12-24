import { createTerrain, type Terrain } from '../tank/terrain'
import type { Motion } from './steering'

export type Sphere = Readonly<{ x: number, y: number, z: number, radius: number }>

// 꼬리 변형까지 포함해 세 어종에 공통으로 적용하는 회전 반경(m).
export const fishRadius = 0.022
export const swimHz = 30
const lookAhead = 0.45
const margin = 0.004
const maxSpeed = 0.115
// 두 틱 사이의 직선 보간이 구의 표면을 자르지 않도록 0.2mm를 남긴다.
const padding = 0.0002
const epsilon = 1e-9

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(v, max))

// 한 틱의 이동까지 포함해 물고기 아래에서 가장 높은 지면을 구한다.
function floorEnvelope({ bounds, grid, heightAt }: Terrain) {
  const { cols, rows, heightMm } = grid
  const reach = fishRadius + maxSpeed / swimHz
  const stepX = (bounds.right - bounds.left) / (cols - 1)
  const stepZ = (bounds.front - bounds.back) / (rows - 1)
  // 성긴 격자에서는 먼 꼭짓점 대신 몸 아래 사각형과 각 칸이 겹치는 부분의 모서리를 읽는다.
  if (stepX > reach || stepZ > reach) {
    return (x: number, z: number) => {
      const left = Math.max(bounds.left, x - reach)
      const right = Math.min(bounds.right, x + reach)
      const back = Math.max(bounds.back, z - reach)
      const front = Math.min(bounds.front, z + reach)
      const endCol = Math.ceil((right - bounds.left) / stepX)
      const endRow = Math.ceil((front - bounds.back) / stepZ)
      let highest = 0
      for (let row = Math.floor((back - bounds.back) / stepZ); row <= endRow; row++) {
        const pz = clamp(bounds.back + row * stepZ, back, front)
        for (let col = Math.floor((left - bounds.left) / stepX); col <= endCol; col++) {
          highest = Math.max(highest, heightAt(clamp(bounds.left + col * stepX, left, right), pz))
        }
      }
      return highest
    }
  }
  const dx = Math.ceil(reach / stepX) + 1
  const dz = Math.ceil(reach / stepZ) + 1
  const heights = heightMm.map((h, i) => {
    const x = i % cols
    const z = Math.floor(i / cols)
    for (let row = Math.max(0, z - dz); row <= Math.min(rows - 1, z + dz); row++) {
      for (let col = Math.max(0, x - dx); col <= Math.min(cols - 1, x + dx); col++) {
        h = Math.max(h, heightMm[row * cols + col])
      }
    }
    return h
  })
  return createTerrain({ ...grid, heightMm: heights }, bounds).heightAt
}

export function hasSwimSpace(terrain: Terrain, obstacles: readonly Sphere[]) {
  // 수면과 바닥에 동시에 닿을 때의 반올림 오차를 빈 공간으로 보지 않는다.
  const { left, right, back, front, surface } = terrain.bounds
  const limit = surface - 2 * fishRadius - epsilon
  if (right - left <= 2 * fishRadius + epsilon || front - back <= 2 * fishRadius + epsilon ||
      terrain.grid.heightMm.every(mm => mm / 1000 >= limit)) return false
  // 수면 바로 아래가 전부 비어 있으면 지형 탐색을 생략한다.
  if (terrain.grid.heightMm.every(mm => mm / 1000 < limit) &&
      obstacles.every(o => o.y + o.radius + padding < limit)) return true

  return findSpace(terrain.bounds, obstacles, floorEnvelope(terrain)) !== null
}

type Point = Pick<Motion, 'x' | 'y' | 'z'>

function findSpace(
  { left, right, back, front, surface }: Terrain['bounds'], obstacles: readonly Sphere[],
  floor: ReturnType<typeof floorEnvelope>, origin?: Point,
) {
  const width = right - left - 2 * fishRadius
  const depth = front - back - 2 * fishRadius
  const top = surface - fishRadius
  // 중앙과 양쪽 끝을 포함하고 48mm 통로를 놓치지 않도록 회피 여유 폭의 절반 이하로 나눈다.
  const cols = 2 * Math.ceil(width / margin)
  const rows = 2 * Math.ceil(depth / margin)
  const blocked: { low: number, high: number }[] = []
  let nearest: Point | null = null
  let distance2 = Infinity
  // 각 수직선에서 구들이 막는 높이 구간을 합쳐 중간에 남은 틈도 찾는다.
  for (let row = 0; row <= rows; row++) {
    const z = back + fishRadius + depth * row / rows
    const nearby = obstacles.filter(o => Math.abs(z - o.z) < o.radius + fishRadius + padding)
    for (let col = 0; col <= cols; col++) {
      const x = left + fishRadius + width * col / cols
      const horizontal2 = origin ? (x - origin.x) ** 2 + (z - origin.z) ** 2 : 0
      if (horizontal2 >= distance2) continue
      let y = floor(x, z) + fishRadius
      if (top - y <= epsilon) continue
      blocked.length = 0
      for (const o of nearby) {
        const h2 = (o.radius + fishRadius + padding) ** 2 - (x - o.x) ** 2 - (z - o.z) ** 2
        if (h2 <= 0) continue
        const h = Math.sqrt(h2)
        if (o.y + h > y && o.y - h < top) blocked.push({ low: o.y - h, high: o.y + h })
      }
      blocked.sort((a, b) => a.low - b.low)
      for (let i = 0; i <= blocked.length; i++) {
        const ceiling = blocked[i]?.low ?? top
        if (ceiling - y > epsilon) {
          if (!origin) return { x, y, z }
          const height = clamp(origin.y, y, ceiling)
          const d2 = horizontal2 + (height - origin.y) ** 2
          if (d2 < distance2) {
            nearest = { x, y: height, z }
            distance2 = d2
          }
        }
        if (blocked[i]) y = Math.max(y, blocked[i].high)
      }
    }
  }
  return nearest
}

// 예상 이동 구간에서 구에 닿는 경우에만 접근 속도를 줄이고 접선 방향은 유지한다.
function steer(f: Motion, obstacle: Sphere) {
  const x = f.x - obstacle.x
  const y = f.y - obstacle.y
  const z = f.z - obstacle.z
  const radius = obstacle.radius + fishRadius + margin
  const dot = x * f.vx + y * f.vy + z * f.vz
  if (dot >= 0) return
  const speed2 = f.vx * f.vx + f.vy * f.vy + f.vz * f.vz
  const t = Math.min(lookAhead, -dot / speed2)
  const d2 = x * x + y * y + z * z
  if (d2 + t * (2 * dot + t * speed2) >= radius * radius) return
  const d = Math.sqrt(d2)
  const change = -dot / d - Math.max(0, d - radius) / lookAhead
  f.vx += change * x / d
  f.vy += change * y / d
  f.vz += change * z / d
  // 정면으로 맞닥뜨린 경우에도 비켜 나갈 방향을 만든다.
  if (dot * dot > 0.96 * d2 * speed2) {
    if (Math.abs(y) > 0.8 * d) f.vx += change * 0.6
    else f.vy += change * 0.6
  }
}

export function createFishMover(terrain: Terrain, obstacles: readonly Sphere[]) {
  const { bounds } = terrain
  const floor = floorEnvelope(terrain)
  const left = bounds.left + fishRadius
  const right = bounds.right - fishRadius
  const back = bounds.back + fishRadius
  const front = bounds.front - fishRadius
  const top = bounds.surface - fishRadius

  function confine(f: Motion) {
    f.x = clamp(f.x, left, right)
    f.z = clamp(f.z, back, front)
    f.y = clamp(f.y, floor(f.x, f.z) + fishRadius, top)
  }

  return function move(f: Motion, seconds: number) {
    const startX = f.x, startY = f.y, startZ = f.z
    for (const obstacle of obstacles) steer(f, obstacle)
    const x = clamp(f.x + f.vx * lookAhead, left + margin, right - margin)
    const z = clamp(f.z + f.vz * lookAhead, back + margin, front - margin)
    const y = clamp(f.y + f.vy * lookAhead, floor(x, z) + fishRadius + margin, top - margin)
    f.vx = (x - f.x) / lookAhead
    f.vy = (y - f.y) / lookAhead
    f.vz = (z - f.z) / lookAhead
    const scale = maxSpeed / Math.max(maxSpeed, Math.hypot(f.vx, f.vy, f.vz))
    f.vx *= scale
    f.vy *= scale
    f.vz *= scale
    f.x += f.vx * seconds
    f.y += f.vy * seconds
    f.z += f.vz * seconds
    confine(f)

    // 겹친 충돌체의 한쪽을 벗어나면서 다른 쪽으로 들어갈 수 있다.
    for (let pass = 0; pass <= 4 + obstacles.length; pass++) {
      if (f.y > top) break
      let clear = true
      for (const obstacle of obstacles) {
        const dx = f.x - obstacle.x
        const dy = f.y - obstacle.y
        const dz = f.z - obstacle.z
        const r = obstacle.radius + fishRadius + padding
        const d2 = dx * dx + dy * dy + dz * dz
        if (d2 >= r * r) continue
        clear = false
        // 지형과 겹친 구들 사이에서 밀어내기가 반복되면 위로, 수면에 막히면 아래로 빠진다.
        if (pass >= 4) {
          const height = Math.sqrt(r * r - dx * dx - dz * dz) + 0.0001
          const up = obstacle.y + height <= top
          f.y = obstacle.y + (up ? height : -height)
          f.vy = up ? Math.max(0, f.vy) : Math.min(0, f.vy)
          confine(f)
          continue
        }
        const d = Math.sqrt(d2)
        const nx = d ? dx / d : 0
        const ny = d ? dy / d : 1
        const nz = d ? dz / d : 0
        f.x = obstacle.x + nx * (r + 0.0001)
        f.y = obstacle.y + ny * (r + 0.0001)
        f.z = obstacle.z + nz * (r + 0.0001)
        const inward = Math.min(0, nx * f.vx + ny * f.vy + nz * f.vz)
        f.vx -= nx * inward
        f.vy -= ny * inward
        f.vz -= nz * inward
        confine(f)
      }
      if (clear) return true
    }
    // 편집으로 현재 수직선 전체가 막힌 경우에만 주변의 빈 영역을 탐색한다.
    if (seconds === 0) {
      const position = findSpace(bounds, obstacles, floor, { x: startX, y: startY, z: startZ })
      if (!position) return false
      Object.assign(f, position)
    } else {
      // 유영 중 막힌 지형에 들어서면 마지막 유효 위치에서 돌아선다.
      f.x = startX
      f.y = startY
      f.z = startZ
      f.vx = -f.vx
      f.vz = -f.vz
    }
    return true
  }
}
