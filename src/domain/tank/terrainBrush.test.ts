import { expect, test } from 'vitest'
import { tankBounds } from './dimensions'
import { createTerrain } from './terrain'
import { createTerrainStroke } from './terrainBrush'

const bounds = tankBounds({ width: 0.08, depth: 0.04, height: 0.1, waterHeight: 0.05 })
const terrain = createTerrain({
  cols: 9, rows: 5, heightMm: Array(45).fill(12), substrate: Array(45).fill('sand'),
}, bounds)

test('중복 입력과 빠른 이동 모두 한 획의 처음값과 최종값만 남기고 칸 사이를 이어 칠한다', () => {
  const stroke = createTerrainStroke(terrain, { tool: 'raise', radiusMm: 10 })
  stroke.paint(-0.03, 0)
  stroke.paint(0.03, 0)
  for (let i = 0; i < 500; i++) stroke.paint(0, 0)
  expect(stroke.patch).toEqual({
    kind: 'terrain',
    cells: [19, 20, 21, 22, 23, 24, 25].map(index => ({
      index, before: { heightMm: 12, substrate: 'sand' }, after: { heightMm: 22, substrate: 'sand' },
    })),
  })
  expect(stroke.heightAt(0, 0.005)).toBeCloseTo(0.017)
  expect(terrain.heightAt(0, 0.005)).toBe(0.012)
})

test('한 획에서 가장 가까이 지난 위치로 높이를 정하고 바닥과 수면 1mm 아래에서 멈춘다', () => {
  const raise = createTerrainStroke(terrain, { tool: 'raise', radiusMm: 20 })
  raise.paint(-0.01, 0)
  expect(raise.heightAt(0, 0)).toBe(0.018)
  raise.paint(0, 0)
  raise.paint(0.01, 0)
  expect(raise.heightAt(0, 0)).toBe(0.022)
  expect(raise.patch.cells.filter(cell => cell.index === 22)).toEqual([{
    index: 22, before: { heightMm: 12, substrate: 'sand' }, after: { heightMm: 22, substrate: 'sand' },
  }])
  const shallow = createTerrain({
    cols: 2, rows: 2, heightMm: [0, 4, 44, 49], substrate: ['soil', 'sand', 'gravel', 'sand'],
  }, bounds)
  const up = createTerrainStroke(shallow, { tool: 'raise', radiusMm: 10 })
  up.paint(-0.039, 0.019)
  up.paint(bounds.right, bounds.front)
  expect(up.patch.cells.map(c => [c.index, c.after.heightMm])).toEqual([[2, 49]])
  const down = createTerrainStroke(shallow, { tool: 'lower', radiusMm: 10 })
  down.paint(bounds.left, bounds.back)
  down.paint(0.015, -0.01)
  expect(down.patch.cells.map(c => [c.index, c.after.heightMm])).toEqual([[1, 0]])
})

test('바닥재 칠하기는 높이를 보존하고 수조 밖을 거친 궤적과 같은 재질은 건너뛴다', () => {
  const stroke = createTerrainStroke(terrain, { tool: 'gravel', radiusMm: 6 })
  stroke.paint(bounds.left, bounds.back)
  stroke.paint(-1, 0)
  stroke.paint(bounds.right, bounds.front)
  stroke.paint(NaN, 0)
  expect(stroke.patch.cells.map(c => [c.index, c.after])).toEqual([
    [0, { heightMm: 12, substrate: 'gravel' }], [44, { heightMm: 12, substrate: 'gravel' }],
  ])
  const same = createTerrainStroke(terrain, { tool: 'sand', radiusMm: 20 })
  same.paint(0, 0)
  expect(same.patch.cells).toHaveLength(0)
})

test.each([0, -1, NaN, Infinity])('잘못된 반경 %dmm로 획을 시작하지 않는다', radiusMm => {
  expect(() => createTerrainStroke(terrain, { tool: 'lower', radiusMm })).toThrow(RangeError)
})
