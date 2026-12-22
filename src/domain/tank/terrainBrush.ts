import { createTerrain, type Terrain, type TerrainGrid } from './terrain'

type Substrate = TerrainGrid['substrate'][number]
export type TerrainBrush = Readonly<{ tool: 'raise' | 'lower' | Substrate, radiusMm: number }>
type Cell = { heightMm: number, substrate: Substrate }
export type TerrainChange = { index: number, before: Cell, after: Cell }
export type TerrainPatch = { kind: 'terrain', cells: readonly TerrainChange[] }

export function applyTerrainPatch({ grid, bounds }: Terrain, patch: TerrainPatch, reverse = false) {
  if (patch.kind !== 'terrain' || !patch.cells.length || patch.cells.length > grid.heightMm.length) return null
  let heightMm: number[] | undefined
  let substrate: Substrate[] | undefined
  const seen = new Set<number>()
  for (const cell of patch.cells) {
    const { index } = cell
    const before = reverse ? cell.after : cell.before
    const after = reverse ? cell.before : cell.after
    if (!Number.isInteger(index) || index < 0 || index >= grid.heightMm.length || seen.has(index) ||
        grid.heightMm[index] !== before.heightMm || grid.substrate[index] !== before.substrate ||
        (before.heightMm === after.heightMm && before.substrate === after.substrate)) return null
    seen.add(index)
    if (before.heightMm !== after.heightMm) {
      heightMm ??= grid.heightMm.slice()
      heightMm[index] = after.heightMm
    }
    if (before.substrate !== after.substrate) {
      substrate ??= grid.substrate.slice()
      substrate[index] = after.substrate
    }
  }
  try {
    return createTerrain({ ...grid, heightMm: heightMm ?? grid.heightMm, substrate: substrate ?? grid.substrate }, bounds)
  } catch (error) {
    if (error instanceof RangeError) return null
    throw error
  }
}

export function createTerrainStroke(terrain: Terrain, { tool, radiusMm }: TerrainBrush) {
  if (!Number.isInteger(radiusMm) || radiusMm <= 0 || !['raise', 'lower', 'sand', 'soil', 'gravel'].includes(tool)) {
    throw new RangeError('브러시 종류와 반경을 확인하세요.')
  }
  const { grid, bounds } = terrain
  const { rows, cols, heightMm, substrate } = grid
  const { left, right, back, front, surface } = bounds
  const dx = (right - left) / (cols - 1)
  const dz = (front - back) / (rows - 1)
  const radius = radiusMm / 1000
  const ceiling = Math.min(449, Math.round(surface * 1000) - 1)
  const changes = new Map<number, TerrainChange>()
  const cells: TerrainChange[] = []
  const patch: TerrainPatch = { kind: 'terrain', cells }
  const sample = (index: number) => changes.get(index)?.after.heightMm ?? heightMm[index]
  let previous: { x: number, z: number } | undefined

  function paint(x: number, z: number) {
    const updated: TerrainChange[] = []
    if (!(x >= left && x <= right && z >= back && z <= front)) {
      previous = undefined
      return updated
    }
    // 빈 어항처럼 격자가 성기면 브러시가 점 사이에 빠지지 않게 가까운 점에 맞춘다.
    if (dx > radius) x = left + Math.round((x - left) / dx) * dx
    if (dz > radius) z = back + Math.round((z - back) / dz) * dz
    const start = previous ?? { x, z }
    previous = { x, z }
    const vx = x - start.x
    const vz = z - start.z
    const length2 = vx * vx + vz * vz
    const firstCol = Math.max(0, Math.ceil((Math.min(x, start.x) - radius - left) / dx))
    const lastCol = Math.min(cols - 1, Math.floor((Math.max(x, start.x) + radius - left) / dx))
    const firstRow = Math.max(0, Math.ceil((Math.min(z, start.z) - radius - back) / dz))
    const lastRow = Math.min(rows - 1, Math.floor((Math.max(z, start.z) + radius - back) / dz))

    // 선분까지의 최단 거리로 한 획의 영향도를 정해 입력 간격과 횟수에 따른 차이를 줄인다.
    for (let row = firstRow; row <= lastRow; row++) {
      for (let col = firstCol; col <= lastCol; col++) {
        const px = left + col * dx - start.x
        const pz = back + row * dz - start.z
        const t = length2 ? Math.max(0, Math.min(1, (px * vx + pz * vz) / length2)) : 0
        const d2 = ((px - vx * t) ** 2 + (pz - vz * t) ** 2) / (radius * radius)
        if (d2 > 1) continue
        const index = row * cols + col
        const existing = changes.get(index)
        const initial = heightMm[index]
        let height = initial
        let material = substrate[index]
        if (tool === 'raise' || tool === 'lower') {
          const amount = Math.round(10 * (1 - d2) ** 2)
          height = tool === 'raise' ? Math.min(ceiling, initial + amount) : Math.max(0, initial - amount)
          if (Math.abs(height - initial) <= Math.abs(sample(index) - initial)) continue
        } else {
          if (material === tool || existing) continue
          material = tool
        }
        const after = { heightMm: height, substrate: material }
        const change = existing ?? { index, before: { heightMm: initial, substrate: substrate[index] }, after }
        if (existing) change.after = after
        else {
          changes.set(index, change)
          cells.push(change)
        }
        updated.push(change)
      }
    }
    return updated
  }

  return {
    paint, patch,
    leave() { previous = undefined },
    heightAt: (x: number, z: number) => terrain.heightAt(x, z, sample),
  }
}
