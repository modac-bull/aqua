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
