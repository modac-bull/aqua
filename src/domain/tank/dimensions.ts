// 유리 두께를 제외한 내부 치수(m).
export const tankSizes = {
  nano30: { width: 0.30, depth: 0.30, height: 0.30 },
  standard60: { width: 0.60, depth: 0.30, height: 0.36 },
  wide90: { width: 0.90, depth: 0.45, height: 0.45 },
} as const

export type TankPreset = keyof typeof tankSizes

export type TankDimensions = Readonly<{
  width: number
  depth: number
  height: number
  waterHeight: number
}>

export type TankBounds = ReturnType<typeof tankBounds>

export function tankBounds({ width, depth, height, waterHeight }: TankDimensions) {
  if (![width, depth, height, waterHeight].every(n => Number.isFinite(n) && n > 0)) {
    throw new RangeError('수조 치수와 수위는 양의 유한한 값이어야 합니다.')
  }
  if (waterHeight >= height) throw new RangeError('수면은 수조 상단보다 낮아야 합니다.')

  return {
    left: -width / 2, right: width / 2,
    bottom: 0, top: height,
    back: -depth / 2, front: depth / 2,
    surface: waterHeight,
  }
}
