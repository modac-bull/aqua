import { hasSwimSpace, type Sphere } from '../fish/avoidance'
import { placementModel, type ModelCatalog } from './catalog'
import type { TankBounds } from './dimensions'
import type { Placement } from './placement'
import type { Terrain } from './terrain'

export type Collider = Sphere & Readonly<{ id: string, volumeL: number }>

// 원본 GLB의 삼각형으로 구한 부피(L)를 각 충돌 구체의 부피에 비례해 나눈다.
export function placementObstacles(catalog: ModelCatalog, items: readonly Placement[]): readonly Collider[] {
  const spheres: Collider[] = []
  for (const { id, assetId, pose } of items) {
    const model = placementModel(catalog, assetId)
    if (model.kind === 'plant') continue
    const [px, py, pz] = pose.positionM
    const [cx, cy, cz] = pose.rotationXYZRad.map(Math.cos)
    const [sx, sy, sz] = pose.rotationXYZRad.map(Math.sin)
    const scale = pose.scale / 1000
    const local = model.spheresMm
    const weight = local.reduce((sum, sphere) => sum + sphere[3] ** 3, 0)
    const volume = model.volumeL * pose.scale ** 3
    for (const [x, y, z, radius] of local) {
      // 장면의 XYZ 오일러 회전은 로컬 점에 Z → Y → X 순으로 적용한다.
      const x1 = cz * x - sz * y
      const y1 = sz * x + cz * y
      const z2 = cy * z - sy * x1
      spheres.push({
        id,
        volumeL: volume * radius ** 3 / weight,
        x: px + scale * (cy * x1 + sy * z),
        y: py + scale * (cx * y1 - sx * z2),
        z: pz + scale * (sx * y1 + cx * z2),
        radius: scale * radius,
      })
    }
  }
  return spheres
}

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
