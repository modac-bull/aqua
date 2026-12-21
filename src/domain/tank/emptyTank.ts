import { tankBounds, tankSizes, type TankPreset } from './dimensions'
import type { TerrainGrid } from './terrain'

type EmptyTankInput = {
  id: string
  name: string
  preset: TankPreset
  waterHeightMm: number
  seed: number
}

export function createEmptyTank({ id, name, preset, waterHeightMm, seed }: EmptyTankInput) {
  if (typeof id !== 'string' || !/^[A-Za-z0-9_-]{1,64}$/.test(id)) {
    throw new RangeError('어항 ID는 영문, 숫자, 밑줄, 하이픈으로 구성된 1~64자여야 합니다.')
  }
  const trimmed = typeof name === 'string' ? name.trim() : ''
  if (!trimmed || [...trimmed].length > 60) {
    throw new RangeError('어항 이름은 앞뒤 공백을 제외하고 1~60자여야 합니다.')
  }
  if (typeof preset !== 'string' || !Object.hasOwn(tankSizes, preset)) {
    throw new RangeError('지원하지 않는 어항 규격입니다.')
  }
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff) {
    throw new RangeError('seed는 부호 없는 32비트 정수여야 합니다.')
  }
  if (!Number.isInteger(waterHeightMm)) throw new RangeError('수위는 mm 단위의 정수여야 합니다.')

  const size = tankSizes[preset]
  const bounds = tankBounds({ ...size, waterHeight: waterHeightMm / 1000 })
  const terrain: TerrainGrid = {
    cols: 2, rows: 2,
    heightMm: [0, 0, 0, 0],
    substrate: ['sand', 'sand', 'sand', 'sand'],
  }
  // 빈 어항은 바닥과 자연물의 부피가 0이므로 바닥 면적(m²) × 수위(mm)가 곧 물 용량(L)이다.
  const waterVolumeL = size.width * size.depth * waterHeightMm
  return {
    tank: { id, name: trimmed, preset, waterHeightMm, seed, terrain, hardscape: [], plants: [], fish: [] },
    bounds,
    waterVolumeL,
  } as const
}
