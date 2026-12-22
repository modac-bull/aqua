import { expect, test } from 'vitest'
import { tankBounds } from '../domain/tank/dimensions'
import { createTerrain } from '../domain/tank/terrain'
import { applyTerrainPatch, createTerrainStroke } from '../domain/tank/terrainBrush'
import { quietForestSeed, quietForestTank, quietForestTerrain } from '../presets/quietForest'
import { terrainGeometry, updateTerrainCells } from '../scene/terrainGeometry'

const tank = tankBounds(quietForestTank)
const grid = quietForestTerrain(quietForestSeed)
const { cols, rows, heightMm, substrate } = grid

test('같은 seed로 좌우 소일 언덕 사이의 모래길을 재현한다', () => {
  expect(quietForestTerrain(quietForestSeed)).toEqual(grid)
  for (let start = 0; start < rows * cols; start += cols) {
    const materials = substrate.slice(start, start + cols)
    const heights = heightMm.slice(start, start + cols)
    const left = materials.indexOf('sand')
    const right = materials.lastIndexOf('sand')
    expect(left).toBeGreaterThan(0)
    expect(materials.slice(left, right + 1)).not.toContain('soil')
    const hill = (h: number, i: number) => materials[i] === 'soil' && h > heights[left]
    expect(heights.some((h, i) => i < left && hill(h, i))).toBe(true)
    expect(heights.some((h, i) => i > right && hill(h, i))).toBe(true)
  }
})

test('메시 전체가 수조 안에 있고 네 모서리와 중앙의 표면 높이가 입력과 같다', () => {
  const terrain = createTerrain(grid, tank)
  const geometry = terrainGeometry(terrain)
  geometry.computeBoundingBox()
  const { min, max } = geometry.boundingBox!
  expect(min.x).toBeCloseTo(tank.left, 7)
  expect(max.x).toBeCloseTo(tank.right, 7)
  expect(min.z).toBeCloseTo(tank.back, 7)
  expect(max.z).toBeCloseTo(tank.front, 7)
  expect(min.y).toBeGreaterThanOrEqual(tank.bottom)
  expect(max.y).toBeLessThan(tank.surface)

  const p = geometry.getAttribute('position')
  for (const [u, v] of [[0, 0], [1, 0], [0, 1], [1, 1], [0.5, 0.5]]) {
    const x = (u - 0.5) * quietForestTank.width
    const z = (v - 0.5) * quietForestTank.depth
    const height = heightMm[v * (rows - 1) * cols + u * (cols - 1)] / 1000
    let top = -Infinity
    for (let i = 0; i < p.count; i++) {
      if (Math.abs(p.getX(i) - x) < 1e-7 && Math.abs(p.getZ(i) - z) < 1e-7) top = Math.max(top, p.getY(i))
    }
    expect(top).toBeCloseTo(height, 7)
    expect(terrain.heightAt(x, z)).toBeCloseTo(height, 7)
  }
  geometry.dispose()
})

test.each(['raise', 'lower', 'gravel'] as const)('%s 미리보기와 취소는 모서리 단면까지 같은 버퍼에서 갱신한다', tool => {
  const terrain = createTerrain(grid, tank)
  const live = terrainGeometry(terrain)
  const positions = live.getAttribute('position')
  const stroke = createTerrainStroke(terrain, { tool, radiusMm: 30 })
  for (const [x, z] of [[tank.left, tank.back], [tank.right, tank.front]]) {
    const changed = stroke.paint(x, z)
    updateTerrainCells(live, terrain, changed, 'after')
    stroke.leave()
  }
  const changed = applyTerrainPatch(terrain, stroke.patch)!
  for (const expected of [changed, terrain]) {
    if (expected === terrain) updateTerrainCells(live, terrain, stroke.patch.cells, 'before')
    const reference = terrainGeometry(expected)
    expect(live.getAttribute('position')).toBe(positions)
    for (const key of ['position', 'color', 'uv', 'normal']) {
      const values = reference.getAttribute(key).array
      expect(live.getAttribute(key).array.every((value, i) => value === values[i]), key).toBe(true)
    }
    reference.dispose()
  }
  live.dispose()
})
