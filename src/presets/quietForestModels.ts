import type { Fish, Pose } from '../contracts/generated/save-v1'
import type { Collider } from '../domain/tank/layout'
import type { ModelId, Placement, TankContents } from '../domain/tank/placement'
import type { Terrain } from '../domain/tank/terrain'
import type { Catalog } from '../domain/tank/validate'

export const quietForestCatalog: Catalog = new Map([
  ['rock-a', { kind: 'rock' }],
  ['wood-a', { kind: 'wood' }],
  ['anubias-a', { kind: 'plant', attachment: 'surface' }],
  ['carpet-a', { kind: 'plant', attachment: 'ground' }],
  ['stem-a', { kind: 'plant', attachment: 'ground' }],
  ['neon-tetra', { kind: 'fish' }],
])

export const neonTetraUrl = '/assets/models/neon-tetra.glb'

export const modelCatalog: Record<ModelId, string> = {
  'rock-a': '/assets/models/rock-a.glb',
  'wood-a': '/assets/models/wood-a.glb',
  'stem-a': '/assets/models/stem-a.glb',
  'carpet-a': '/assets/models/carpet-a.glb',
  'anubias-a': '/assets/models/anubias-a.glb',
}

// 원본 GLB의 삼각형 묶음을 감싸는 로컬 구체 [x, y, z, 반지름] (mm).
const collisionSpheres = {
  'rock-a': [[5, 8, 1, 56]],
  'wood-a': [
    [-192, 125, -14, 27], [-151, 127, -25, 30], [-143, 66, 47, 25], [-126, 151, 13, 29],
    [-113, 54, 35, 23], [-109, 107, -1, 32], [-99, -12, 53, 20], [-92, 26, -48, 18],
    [-75, 147, 2, 26], [-73, 80, 3, 35], [-68, 55, 19, 32], [-65, 11, 48, 28],
    [-63, 49, -31, 27], [-48, 115, 1, 26], [-36, 22, 19, 29], [-34, 146, -6, 23],
    [-30, 56, -6, 32], [-18, 98, -23, 34], [-4, 22, 3, 33], [7, -9, -6, 35],
    [26, 39, -6, 34], [31, 19, 30, 37], [51, 24, -23, 32], [54, 87, -8, 30],
    [57, -14, 41, 33], [78, -4, -39, 16],
  ],
} as const

// 원본 GLB의 삼각형으로 구한 부피(L)를 각 충돌 구체의 부피에 비례해 나눈다.
const modelVolumeL = { 'rock-a': 0.303252, 'wood-a': 0.426277 }

export function quietForestObstacles(items: readonly Placement[]): readonly Collider[] {
  const spheres: Collider[] = []
  for (const { id, assetId, pose } of items) {
    if (assetId !== 'rock-a' && assetId !== 'wood-a') continue
    const [px, py, pz] = pose.positionM
    const [cx, cy, cz] = pose.rotationXYZRad.map(Math.cos)
    const [sx, sy, sz] = pose.rotationXYZRad.map(Math.sin)
    const scale = pose.scale / 1000
    const local = collisionSpheres[assetId]
    const weight = local.reduce((sum, sphere) => sum + sphere[3] ** 3, 0)
    const volume = modelVolumeL[assetId] * pose.scale ** 3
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

export function populateQuietForest(terrain: Terrain, seed: number): TankContents {
  const hardscape: TankContents['hardscape'] = []
  const plants: TankContents['plants'] = []
  function ground(id: string, assetId: ModelId, x: number, z: number, yaw: number, scale: number) {
    const pose: Pose = { positionM: [x, terrain.heightAt(x, z), z], rotationXYZRad: [0, yaw, 0], scale }
    const kind = quietForestCatalog.get(assetId)?.kind
    if (kind === 'rock' || kind === 'wood') hardscape.push({ id, kind, assetId, pose })
    else if (kind === 'plant') plants.push({ id, assetId, parentId: null, pose, growth: 0.5 })
    else throw new RangeError(`배치할 수 없는 모델입니다. (${assetId})`)
  }

  ground('wood1', 'wood-a', 0.154, 0.014, 0.06, 1)
  ground('rock1', 'rock-a', -0.155, 0.016, 0.6, 1.38)
  ground('rock2', 'rock-a', -0.085, 0.044, -0.65, 0.78)
  ground('rock3', 'rock-a', -0.216, 0.057, 2.6, 0.88)
  ground('rock4', 'rock-a', 0.213, 0.031, -1.2, 1.02)
  ground('rock5', 'rock-a', 0.15, 0.073, 0.9, 0.59)
  ground('rock6', 'rock-a', 0.096, 0.091, 2.5, 0.4)
  ground('rock7', 'rock-a', -0.142, 0.109, -1.48, 0.47)
  ground('rock8', 'rock-a', 0.226, 0.105, 1.3, 0.46)

  function attach(id: string, parentId: string, pose: Pose) {
    plants.push({ id, assetId: 'anubias-a', parentId, pose, growth: 0.5 })
  }
  attach('leaf1', 'wood1', { positionM: [-0.026, 0.052, 0.012], rotationXYZRad: [0.35, -0.6, 0.1], scale: 1.1 })
  attach('leaf2', 'wood1', { positionM: [-0.085, 0.084, 0.008], rotationXYZRad: [0.2, 1, 0.45], scale: 0.74 })
  attach('leaf3', 'wood1', { positionM: [0.022, 0.027, 0.019], rotationXYZRad: [0.75, 2, -0.6], scale: 1 })
  attach('leaf4', 'rock1', { positionM: [-0.03, 0.033, 0.014], rotationXYZRad: [0.57, 1.2, 0.55], scale: 0.76 })
  attach('leaf5', 'rock1', { positionM: [0.02, 0.028, 0.014], rotationXYZRad: [0.23, 0.7, -0.6], scale: 0.51 })

  // 군락마다 별도의 난수열을 사용해 한쪽 식재 수를 바꿔도 다른 쪽을 유지한다.
  function patch(id: string, asset: 'stem-a' | 'carpet-a', x: number, z: number,
    count: number, step: number, size: number) {
    let state = seed
    for (const char of id) state = Math.imul(state, 31) + char.charCodeAt(0)
    const random = () => {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0
      return state / 2 ** 32
    }
    for (let i = 0; i < count; i++) {
      ground(`${id}-${i}`, asset, x + step * (i + 0.4 * (random() - 0.5)),
        z + 0.024 * (random() - 0.5), random() * 2 * Math.PI, size * (0.7 + 0.4 * random()))
    }
  }

  patch('back-left', 'stem-a', -0.255, -0.105, 8, 0.024, 0.96)
  patch('back-right', 'stem-a', 0.255, -0.105, 10, -0.024, 1.07)
  patch('mid-left', 'stem-a', -0.252, -0.049, 7, 0.023, 0.65)
  patch('mid-right', 'stem-a', 0.252, -0.05, 8, -0.025, 0.73)
  patch('side-left', 'stem-a', -0.269, 0.021, 3, 0.02, 0.59)
  patch('side-right', 'stem-a', 0.267, 0.012, 3, -0.022, 0.64)
  patch('front-left', 'carpet-a', -0.264, 0.112, 7, 0.023, 0.86)
  patch('front-right', 'carpet-a', 0.266, 0.114, 9, -0.023, 0.95)
  patch('bank-left', 'carpet-a', -0.264, 0.077, 10, 0.022, 1.02)
  patch('bank-right', 'carpet-a', 0.261, 0.075, 6, -0.026, 1.24)
  patch('path-left', 'carpet-a', -0.093, 0.005, 4, 0.018, 0.86)
  patch('path-right', 'carpet-a', 0.09, -0.024, 4, -0.016, 0.9)

  const fish = Array.from({ length: 10 }, (_, i): Fish => ({
    id: `f${i + 1}`, speciesId: 'neon-tetra', ageSec: 0, satiety: 1, stress: 0,
  }))
  return { hardscape, plants, fish }
}
