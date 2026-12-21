import type { Tank } from '../contracts/generated/save-v1'
import { tankSizes, type TankDimensions } from '../domain/tank/dimensions'
import { populateQuietForest, quietForestObstacles } from './quietForestModels'

export const quietForestSeed = 42
export const quietForest = {
  id: 'quiet-forest', name: '고요한 숲', preset: 'standard60', waterHeightMm: 330, seed: quietForestSeed,
  layout: { terrain: quietForestTerrain, populate: populateQuietForest, obstacles: quietForestObstacles },
} as const

export const quietForestTank: TankDimensions = {
  ...tankSizes[quietForest.preset],
  waterHeight: quietForest.waterHeightMm / 1000,
}

function hill(x: number, z: number) {
  return Math.exp(-(x * x + z * z))
}

export function quietForestTerrain(seed: number): Tank['terrain'] {
  const cols = 129
  const rows = 65
  const spacing = quietForestTank.width / (cols - 1)
  const heightMm: Tank['terrain']['heightMm'] = [0, 0, 0, 0]
  const substrate: Tank['terrain']['substrate'] = ['sand', 'sand', 'sand', 'sand']

  // 뒤로 갈수록 모래길이 좁아지고 바닥이 높아진다. 길 폭은 m, 높이는 mm다.
  for (let row = 0; row < rows; row++) {
    const rear = 1 - row / (rows - 1)
    const bend = 0.042 * Math.sin(7 * rear - 1.1) + 0.005 * Math.sin(19 * rear)
    const halfPath = 0.092 - 0.076 * rear
    for (let col = 0; col < cols; col++) {
      const x = spacing * (col - (cols - 1) / 2)
      const noise = Math.sin(seed + col * 12.9898 + row * 78.233) * 43758.5453
      const grain = noise - Math.floor(noise) - 0.5
      const shore = Math.abs(x - bend) - halfPath
      // 모래길 중간에 소일 한 칸이 끼지 않도록 경계의 흔들림을 반 칸으로 제한한다.
      const sand = shore < grain * spacing
      const slope = Math.max(0, Math.min(1, shore / 0.084))
      const soil = 75 * hill((x + 0.175) / 0.117, (rear - 0.7) / 0.38)
        + 58 * hill((x - 0.182) / 0.12, (rear - 0.6) / 0.42)
        + 28 * hill((x + 0.26) / 0.07, (rear - 0.28) / 0.22)
        + 24 * hill((x - 0.28) / 0.083, (rear - 0.88) / 0.34)
      const height = 16 + 59 * rear + (sand ? 1 : 3) * grain
        + slope * slope * (3 - 2 * slope) * (soil + 7 + 3 * Math.sin(x * 86 + rear * 15))
      const index = row * cols + col
      heightMm[index] = Math.round(height)
      substrate[index] = sand ? 'sand' : 'soil'
    }
  }
  return { cols, rows, heightMm, substrate }
}
