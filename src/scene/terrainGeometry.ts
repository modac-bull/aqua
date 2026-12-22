import { BufferGeometry, Color, Float32BufferAttribute } from 'three'
import type { Terrain } from '../domain/tank/terrain'
import type { TerrainChange } from '../domain/tank/terrainBrush'

const colors = {
  soil: new Color('#513728'),
  sand: new Color('#ffdd9f'),
  gravel: new Color('#948f82'),
}

function writeCell(
  geometry: BufferGeometry, { grid, bounds }: Terrain, index: number, heightMm: number, material: keyof typeof colors,
) {
  const { cols, rows } = grid
  const { left, right, back, front } = bounds
  const c = index % cols
  const r = Math.floor(index / cols)
  const x = left + (right - left) * c / (cols - 1)
  const z = back + (front - back) * r / (rows - 1)
  const h = heightMm / 1000
  const tile = material === 'sand' ? 0.045 : 0.1
  const color = colors[material]

  // 가장자리에 한 줄을 더 두어 유리 안쪽으로 보이는 바닥재 단면까지 닫는다.
  for (let row = r === 0 ? -1 : r; row <= (r === rows - 1 ? rows : r); row++) {
    for (let col = c === 0 ? -1 : c; col <= (c === cols - 1 ? cols : c); col++) {
      const vertex = (row + 1) * (cols + 2) + col + 1
      const floor = c !== col || r !== row
      const shade = floor ? 0.32 : 1
      geometry.getAttribute('position').setXYZ(vertex, x, floor ? 0 : h, z)
      geometry.getAttribute('uv').setXY(vertex, (x + (col - c) * h) / tile, (z + (row - r) * h) / tile)
      geometry.getAttribute('color').setXYZ(vertex, color.r * shade, color.g * shade, color.b * shade)
    }
  }
}

function refresh(geometry: BufferGeometry, height: boolean, material: boolean) {
  geometry.getAttribute('uv').needsUpdate = true
  if (material) geometry.getAttribute('color').needsUpdate = true
  if (height) {
    geometry.getAttribute('position').needsUpdate = true
    geometry.computeVertexNormals()
    geometry.computeBoundingSphere()
    if (geometry.boundingBox) geometry.computeBoundingBox()
  }
}

export function updateTerrainCells(
  geometry: BufferGeometry, terrain: Terrain, changes: readonly TerrainChange[], side: 'before' | 'after',
) {
  if (!changes.length) return
  for (const change of changes) {
    const { heightMm, substrate } = change[side]
    writeCell(geometry, terrain, change.index, heightMm, substrate)
  }
  refresh(geometry, changes.some(c => c.before.heightMm !== c.after.heightMm),
    changes.some(c => c.before.substrate !== c.after.substrate))
}

export function syncTerrain(geometry: BufferGeometry, previous: Terrain, next: Terrain) {
  const { heightMm, substrate } = next.grid
  const moved = previous.bounds !== next.bounds
  for (let i = 0; i < heightMm.length; i++) {
    if (moved || previous.grid.heightMm[i] !== heightMm[i] || previous.grid.substrate[i] !== substrate[i]) {
      writeCell(geometry, next, i, heightMm[i], substrate[i])
    }
  }
  refresh(geometry, moved || previous.grid.heightMm !== heightMm, previous.grid.substrate !== substrate)
}

export function terrainGeometry(terrain: Terrain) {
  const { cols, rows, heightMm, substrate } = terrain.grid
  const stride = cols + 2
  const count = stride * (rows + 2)
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(count * 3, 3))
  geometry.setAttribute('color', new Float32BufferAttribute(count * 3, 3))
  geometry.setAttribute('uv', new Float32BufferAttribute(count * 2, 2))
  for (let i = 0; i < cols * rows; i++) writeCell(geometry, terrain, i, heightMm[i], substrate[i])
  const indices: number[] = []
  for (let row = -1; row < rows; row++) {
    for (let col = -1; col < cols; col++) {
      const corner = (row === -1 || row === rows - 1) && (col === -1 || col === cols - 1)
      if (!corner) {
        const a = (row + 1) * stride + col + 1
        const b = a + stride
        indices.push(a, b, a + 1, a + 1, b, b + 1)
      }
    }
  }

  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}
