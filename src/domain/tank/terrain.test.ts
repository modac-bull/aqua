import { expect, test } from 'vitest'
import { tankBounds } from './dimensions'
import { createTerrain, type TerrainGrid } from './terrain'

const bounds = tankBounds({ width: 0.6, depth: 0.3, height: 0.36, waterHeight: 0.33 })
const grid: TerrainGrid = {
  cols: 3, rows: 2,
  heightMm: [0, 40, 100, 20, 80, 120],
  substrate: ['soil', 'sand', 'soil', 'soil', 'sand', 'gravel'],
}
const { heightAt } = createTerrain(grid, bounds)

test.each([
  [-0.3, -0.15, 0], [0.3, -0.15, 0.1],
  [-0.3, 0.15, 0.02], [0.3, 0.15, 0.12],
  [0, 0, 0.06], [0.3, 0, 0.11], [-0.15, 0.15, 0.05],
  [-0.225, 0.075, 0.02875],
])('좌측 뒤부터 행 우선으로 읽어 (%d, %d) 높이를 m로 보간한다', (x, z, height) => {
  expect(heightAt(x, z)).toBeCloseTo(height, 10)
})

test('129열 격자에서 수위보다 1mm 낮은 최대 높이를 읽는다', () => {
  const tank = tankBounds({ width: 0.9, depth: 0.45, height: 0.5, waterHeight: 0.45 })
  const terrain = createTerrain({
    cols: 129, rows: 2,
    heightMm: Array(258).fill(449), substrate: Array(258).fill('soil'),
  }, tank)
  expect(terrain.heightAt(tank.right, tank.front)).toBe(0.449)
})

test.each([
  [-0.301, 0], [0.301, 0], [0, -0.151], [0, 0.151], [NaN, 0], [0, Infinity],
])('범위 밖 좌표 (%d, %d)를 거부한다', (x, z) => {
  expect(() => heightAt(x, z)).toThrow(RangeError)
})

test.each([
  { rows: 1 }, { cols: 130 }, { rows: 2.5 },
  { heightMm: grid.heightMm.slice(1) }, { substrate: grid.substrate.slice(1) },
  { substrate: Array(6).fill('unknown') },
])('잘못된 격자를 거부한다 %o', change => {
  expect(() => createTerrain({ ...grid, ...change }, bounds)).toThrow(RangeError)
})

test.each([-1, 0.5, NaN, Infinity, 330, 331])('유효하지 않거나 수위 이상인 %dmm를 거부한다', mm => {
  const heightMm = [...grid.heightMm.slice(0, -1), mm]
  expect(() => createTerrain({ ...grid, heightMm }, bounds)).toThrow(RangeError)
})
