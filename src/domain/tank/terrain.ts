import type { TankBounds } from './dimensions'

export type TerrainGrid = Readonly<{
  cols: number
  rows: number
  heightMm: readonly number[]
  substrate: readonly ('soil' | 'sand' | 'gravel')[]
}>

export type Terrain = ReturnType<typeof createTerrain>

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t
}

export function createTerrain(grid: TerrainGrid, bounds: TankBounds) {
  const { cols, rows, heightMm, substrate } = grid
  const { left, right, back, front, surface } = bounds
  if (![cols, rows].every(n => Number.isInteger(n) && n >= 2 && n <= 129)) {
    throw new RangeError('지형의 행과 열은 각각 2~129 사이의 정수여야 합니다.')
  }
  const count = cols * rows
  if (!Array.isArray(heightMm) || !Array.isArray(substrate) ||
      heightMm.length !== count || substrate.length !== count) {
    throw new RangeError('높이와 바닥재의 개수가 격자 크기와 일치해야 합니다.')
  }
  for (let i = 0; i < count; i++) {
    const mm = heightMm[i]
    if (!Number.isInteger(mm) || mm < 0 || mm > 449 || mm / 1000 >= surface) {
      throw new RangeError('지형 높이는 0~449mm의 정수이며 수위보다 낮아야 합니다.')
    }
    const material = substrate[i]
    if (material !== 'soil' && material !== 'sand' && material !== 'gravel') {
      throw new RangeError('지원하지 않는 바닥재입니다.')
    }
  }

  const read = (index: number) => heightMm[index]

  function heightAt(x: number, z: number, sample = read) {
    if (!(x >= left && x <= right && z >= back && z <= front)) {
      throw new RangeError('지형을 벗어난 좌표입니다.')
    }
    const u = (x - left) / (right - left) * (cols - 1)
    const v = (z - back) / (front - back) * (rows - 1)
    // 오른쪽과 앞쪽 끝점은 마지막 셀에서 보간 비율 1로 읽는다.
    const col = Math.min(Math.floor(u), cols - 2)
    const row = Math.min(Math.floor(v), rows - 2)
    const i = row * cols + col
    const backHeight = lerp(sample(i), sample(i + 1), u - col)
    const frontHeight = lerp(sample(i + cols), sample(i + cols + 1), u - col)
    return lerp(backHeight, frontHeight, v - row) / 1000
  }

  return { grid, bounds, heightAt }
}
