import { hasSwimSpace, type Sphere } from '../fish/avoidance'
import type { TankBounds } from './dimensions'
import type { Terrain } from './terrain'

export type Collider = Sphere & Readonly<{ id: string, volumeL: number }>

function outside({ x, y, z, radius }: Sphere, bounds: TankBounds) {
  // 유리에 닿은 곳에서 부동소수점 오차만 허용한다.
  const r = radius - 1e-9
  if (x - r < bounds.left) return 'left'
  if (x + r > bounds.right) return 'right'
  if (z - r < bounds.back) return 'back'
  if (z + r > bounds.front) return 'front'
  if (y - r < bounds.bottom) return 'bottom'
  if (y + r > bounds.top) return 'top'
}

function waterAboveTerrain({ bounds, grid }: Terrain) {
  const { cols, rows, heightMm } = grid
  let sum = 0
  // 양선형 지형에서 한 칸의 평균 높이는 네 꼭짓점 높이의 평균이다.
  for (let row = 0; row < rows - 1; row++) {
    for (let col = 0; col < cols - 1; col++) {
      const i = row * cols + col
      sum += heightMm[i] + heightMm[i + 1] + heightMm[i + cols] + heightMm[i + cols + 1]
    }
  }
  const depthMm = bounds.surface * 1000 - sum / (4 * (rows - 1) * (cols - 1))
  return depthMm * (bounds.right - bounds.left) * (bounds.front - bounds.back)
}

export function checkLayout(terrain: Terrain, obstacles: readonly Collider[]) {
  let displaced = 0
  for (const obstacle of obstacles) {
    const side = outside(obstacle, terrain.bounds)
    if (side) return { ok: false, reason: 'bounds', id: obstacle.id, side } as const
    // 잠긴 높이의 비율 t로 물속에 잠긴 구의 부피 비율을 구한다.
    const t = Math.max(0, Math.min(1, 0.5 + (terrain.bounds.surface - obstacle.y) / (2 * obstacle.radius)))
    displaced += obstacle.volumeL * t * t * (3 - 2 * t)
  }
  const waterVolumeL = waterAboveTerrain(terrain) - displaced
  if (!(waterVolumeL > 1e-9)) return { ok: false, reason: 'volume' } as const
  if (!hasSwimSpace(terrain, obstacles)) return { ok: false, reason: 'swim' } as const
  return { ok: true, waterVolumeL } as const
}
