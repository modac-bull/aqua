import { expect, test } from 'vitest'
import { createSession } from '../application/session'
import { quietForest } from '../presets/quietForest'

function mixedTank() {
  const session = createSession(quietForest)
  session.beginEdit()
  expect(session.addFish('guppy', 4)).toBe(true)
  expect(session.addFish('corydoras', 4)).toBe(true)
  expect(session.applyEdit()).toBe(true)
  return session
}

test('혼영 중 네온테트라는 무리 지어 이동하고 구피는 상층, 코리도라스는 바닥을 탐색한다', () => {
  const { swim, terrain } = mixedTank()
  const heights = { 'neon-tetra': 0, guppy: 0, corydoras: 0 }
  const alignment = { ...heights }
  let nearFloor = 0
  const samples = 600
  for (let i = 0; i < samples; i++) {
    swim.advance(100)
    const sum = { 'neon-tetra': 0, guppy: 0, corydoras: 0 }
    const speed = { ...sum }
    for (const { current: p, species: { id } } of swim.fish) {
      heights[id] += p.y
      sum[id] += p.vx
      speed[id] += Math.abs(p.vx)
      if (id === 'corydoras' && p.y - terrain.heightAt(p.x, p.z) < 0.06) nearFloor++
    }
    // 좌우 속도의 부호가 모두 같으면 1, 서로 상쇄하면 0이다.
    for (const { id } of swim.schools.keys()) {
      if (speed[id]) alignment[id] += Math.abs(sum[id]) / speed[id]
    }
  }
  const midwater = heights['neon-tetra'] / (10 * samples)
  expect(midwater).toBeGreaterThan(0.17)
  expect(heights.guppy / (4 * samples)).toBeGreaterThan(midwater + 0.025)
  expect(heights.corydoras / (4 * samples)).toBeLessThan(midwater - 0.08)
  expect(nearFloor / (4 * samples)).toBeGreaterThan(0.75)
  expect(alignment['neon-tetra'] / samples).toBeGreaterThan(0.8)
  expect(alignment['neon-tetra'] - alignment.corydoras).toBeGreaterThan(0.1 * samples)
})

test('바닥 탐색 중 지형을 높이거나 다시 낮추면 적용한 지면을 따라간다', () => {
  const session = createSession({ ...quietForest, layout: undefined })
  session.beginEdit()
  expect(session.addFish('corydoras', 1)).toBe(true)
  expect(session.applyEdit()).toBe(true)
  for (const heightMm of [90, 0]) {
    session.beginEdit()
    const stroke = session.beginTerrainStroke({ tool: heightMm ? 'raise' : 'lower', radiusMm: 30 })!
    for (const x of [-0.3, 0.3]) for (const z of [-0.15, 0.15]) stroke.paint(x, z)
    for (const cell of stroke.patch.cells) cell.after.heightMm = heightMm
    expect(session.paintTerrain(stroke.patch)).toBe(true)
    expect(session.applyEdit()).toBe(true)
    const { swim } = session
    for (let i = 0; i < 120; i++) swim.advance(100)
    const gap = swim.fish[0].current.y - heightMm / 1000
    expect(gap).toBeGreaterThanOrEqual(swim.radius)
    expect(gap).toBeLessThan(0.06)
  }
})
