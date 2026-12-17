import { BufferGeometry, Color, Float32BufferAttribute } from 'three'
import type { Terrain } from '../domain/tank/terrain'

const colors = {
  soil: new Color('#513728'),
  sand: new Color('#ffdd9f'),
  gravel: new Color('#948f82'),
}

export function terrainGeometry({ grid, bounds }: Terrain) {
  const { cols, rows, heightMm, substrate } = grid
  const { left, right, back, front } = bounds
  const positions: number[] = []
  const tints: number[] = []
  const uv: number[] = []
  const indices: number[] = []

  // 가장자리에 한 줄을 더 두어 유리 안쪽으로 보이는 바닥재 단면까지 닫는다.
  const stride = cols + 2
  for (let row = -1; row <= rows; row++) {
    for (let col = -1; col <= cols; col++) {
      const c = Math.min(cols - 1, Math.max(col, 0))
      const r = Math.min(rows - 1, Math.max(row, 0))
      const i = r * cols + c
      const x = left + (right - left) * c / (cols - 1)
      const z = back + (front - back) * r / (rows - 1)
      const h = heightMm[i] / 1000
      const floor = c !== col || r !== row
      positions.push(x, floor ? 0 : h, z)
      const tile = substrate[i] === 'sand' ? 0.045 : 0.1
      uv.push((x + (col - c) * h) / tile, (z + (row - r) * h) / tile)

      const color = colors[substrate[i]]
      const shade = floor ? 0.32 : 1
      tints.push(color.r * shade, color.g * shade, color.b * shade)

      const corner = (row === -1 || row === rows - 1) && (col === -1 || col === cols - 1)
      if (row < rows && col < cols && !corner) {
        const a = (row + 1) * stride + col + 1
        const b = a + stride
        indices.push(a, b, a + 1, a + 1, b, b + 1)
      }
    }
  }

  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new Float32BufferAttribute(tints, 3))
  geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}
