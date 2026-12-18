import { createTerrain, type Terrain } from '../tank/terrain'
import type { Motion } from './steering'

export type Sphere = Readonly<{ x: number, y: number, z: number, radius: number }>

// 꼬리 변형까지 포함한 네온테트라의 회전 반경(m).
export const fishRadius = 0.022
export const swimHz = 30
const lookAhead = 0.45
const margin = 0.004
const maxSpeed = 0.115

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(v, max))

// 몸 아래 지형의 가장 높은 정점을 미리 구한다. 한 틱의 이동과 셀 보간까지 여유를 둔다.
function floorEnvelope({ bounds, grid }: Terrain) {
  const { cols, rows, heightMm } = grid
  const reach = fishRadius + maxSpeed / swimHz
  const dx = Math.ceil(reach * (cols - 1) / (bounds.right - bounds.left)) + 1
  const dz = Math.ceil(reach * (rows - 1) / (bounds.front - bounds.back)) + 1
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
    for (let pass = 0; pass < 4 + obstacles.length; pass++) {
      let clear = true
      for (const obstacle of obstacles) {
        const dx = f.x - obstacle.x
        const dy = f.y - obstacle.y
        const dz = f.z - obstacle.z
        // 두 틱 사이의 직선 보간이 구의 표면을 자르지 않도록 0.2mm를 남긴다.
        const r = obstacle.radius + fishRadius + 0.0002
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
      if (clear) break
    }
  }
}
