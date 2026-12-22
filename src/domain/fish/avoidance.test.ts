import { expect, test } from 'vitest'
import { tankBounds } from '../tank/dimensions'
import { createTerrain } from '../tank/terrain'
import { createFishMover, fishRadius, swimHz, type Sphere } from './avoidance'
import type { Motion } from './steering'

const bounds = tankBounds({ width: 0.6, depth: 0.3, height: 0.36, waterHeight: 0.33 })
const terrain = createTerrain({
  cols: 2, rows: 2, heightMm: Array(4).fill(30), substrate: Array(4).fill('sand'),
}, bounds)
const dt = 1 / swimHz
const start = { x: 0, y: 0.18, z: 0, vx: 0, vy: 0, vz: 0 }

function clearance(f: Motion, s: Sphere) {
  return Math.hypot(f.x - s.x, f.y - s.y, f.z - s.z) - fishRadius - s.radius
}

test('여섯 경계에 닿기 전에 감속하며 모서리에서 바깥을 향하면 안쪽으로 돌아선다', () => {
  const move = createFishMover(terrain, [])
  for (const side of [-1, 1]) {
    const f = { x: side * 0.26, y: side > 0 ? 0.29 : 0.07, z: side * 0.11,
      vx: side * 0.06, vy: side * 0.06, vz: side * 0.06 }
    move(f, dt)
    for (const speed of [f.vx, f.vy, f.vz]) {
      expect(side * speed).toBeGreaterThan(0)
      expect(side * speed).toBeLessThan(0.06)
    }
    f.x = side * 0.2779
    f.y = side > 0 ? 0.3079 : 0.0521
    f.z = side * 0.1279
    for (let i = 0; i < 90; i++) move(f, dt)
    expect(Math.abs(f.x)).toBeLessThan(0.27)
    expect(Math.abs(f.z)).toBeLessThan(0.12)
    expect(f.y).toBeGreaterThan(0.06)
    expect(f.y).toBeLessThan(0.3)
  }
})

test('진행 방향 지형의 높이를 미리 읽고 몸 아래의 봉우리를 넘는다', () => {
  const ridge = createTerrain({
    cols: 61, rows: 2, heightMm: Array.from({ length: 122 }, (_, i) => i % 61 === 30 ? 100 : 30),
    substrate: Array(122).fill('soil'),
  }, bounds)
  const move = createFishMover(ridge, [])
  const f = { ...start, x: -0.07, y: 0.1, vx: 0.1 }
  move(f, dt)
  expect(f.vy).toBeGreaterThan(0)
  for (let i = 0; i < 60; i++) {
    move(f, dt)
    if (Math.abs(f.x) <= fishRadius) expect(f.y - fishRadius).toBeGreaterThanOrEqual(0.1)
  }
  expect(f.x).toBeGreaterThan(fishRadius)
})

test('격자 간격이 넓은 경사면에서는 물고기 아래의 높이만 반영한다', () => {
  const slope = createTerrain({ ...terrain.grid, heightMm: [329, 0, 0, 0] }, bounds)
  const move = createFishMover(slope, [])
  const deep = { ...start, x: 0.2, z: 0.1, y: 0.05 }
  move(deep, 0)
  expect(deep.y).toBe(0.05)
  const bank = { ...start, x: -0.1, z: -0.05, y: 0.01 }
  move(bank, 0)
  expect(bank.y - fishRadius).toBeGreaterThanOrEqual(slope.heightAt(bank.x - fishRadius, bank.z - fishRadius))
  expect(bank.y + fishRadius).toBeLessThan(bounds.surface)
})

test('구체 정면에서 미리 비켜 가고 중심과 겹친 경우에도 복구한다', () => {
  const obstacle = { x: 0, y: 0.18, z: 0, radius: 0.03 }
  const move = createFishMover(terrain, [obstacle])
  const f = { ...start, x: -0.08, vx: 0.1 }
  move(f, dt)
  expect(f.vx).toBeLessThan(0.1)
  expect(f.vy).toBeGreaterThan(0)
  for (let i = 0; i < 90; i++) {
    f.vx = Math.min(0.1, f.vx + 0.008)
    move(f, dt)
    expect(clearance(f, obstacle)).toBeGreaterThanOrEqual(0)
  }
  expect(f.x).toBeGreaterThan(obstacle.radius)
  const inside = { ...start }
  move(inside, dt)
  expect(clearance(inside, obstacle)).toBeGreaterThanOrEqual(0)
})

test('위쪽에 유영 공간이 없는 구체 내부에서 수면을 넘지 않고 아래로 빠져나온다', () => {
  const obstacle = { x: 0, y: 0.29, z: 0, radius: 0.03 }
  const move = createFishMover(terrain, [obstacle])
  const f = { ...start, y: 0.3 }
  move(f, dt)
  expect(f.y).toBeLessThan(obstacle.y)
  expect(clearance(f, obstacle)).toBeGreaterThanOrEqual(0)
})

test('지름 44mm인 개체가 48mm 통로에서 양쪽에 닿거나 갇히지 않는다', () => {
  const sides = [-0.054, 0.054].map(z => ({ x: 0, y: 0.18, z, radius: 0.03 }))
  const move = createFishMover(terrain, sides)
  const f = { ...start, x: -0.12, z: 0.002, vx: 0.08 }
  for (let i = 0; i < 120; i++) {
    f.vx = Math.min(0.08, f.vx + 0.008)
    move(f, dt)
    for (const side of sides) expect(clearance(f, side)).toBeGreaterThanOrEqual(0)
    if (Math.abs(f.x) < 0.0015) expect(Math.hypot(f.y - start.y, f.z)).toBeLessThan(0.0021)
  }
  expect(f.x).toBeGreaterThan(0.1)
})
