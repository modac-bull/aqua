import { expect, test } from 'vitest'
import { tankBounds } from '../tank/dimensions'
import { createTerrain } from '../tank/terrain'
import { explore, flock } from './steering'

const still = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 }
const tetra = { id: 'neon-tetra', level: 2 / 3, schooling: 1 } as const
const member = (previous = still) => ({ previous, species: tetra, phase: 0 })
const terrain = createTerrain({
  cols: 2, rows: 2, heightMm: [0, 0, 0, 0], substrate: Array(4).fill('sand'),
}, tankBounds({ width: 0.6, depth: 0.3, height: 0.36, waterHeight: 0.33 }))

test('바닥 탐색형은 지면을 향하다가 바로 아래에 돌이 있으면 떠오른다', () => {
  const fish = { ...member({ ...still, y: 0.08 }), species: { id: 'corydoras', level: 'bottom', schooling: 0.16 } } as const
  const rock = { x: 0, y: 0.014, z: 0, radius: 0.04 }
  expect(explore(fish, 'y', 0, 0, terrain, [])).toBeLessThan(0)
  expect(explore(fish, 'y', 0, 0, terrain, [rock])).toBeGreaterThan(0)
  expect(explore(fish, 'y', 0, 0, terrain, [{ ...rock, y: 0.146 }])).toBeLessThan(0)
})

test('다른 어종과는 군집을 이루지 않지만 간격은 벌린다', () => {
  const guppy = { id: 'guppy', level: 0.82, schooling: 0.22 } as const
  const other = { previous: { ...still, x: 0.1, vz: 0.07 }, species: guppy, phase: 1 }
  const group = [member(), other]
  expect(flock(group, 0, 'x')).toBe(0)
  expect(flock(group, 0, 'z')).toBe(0)
  other.previous.x = 0.07
  other.previous.vx = -0.08
  expect(flock(group, 0, 'x')).toBeLessThan(0)
  expect(flock(group, 1, 'x')).toBeGreaterThan(0)
  other.previous.vx = 0.08
  expect(flock(group, 0, 'x')).toBe(0)
  other.previous.x = 0.03
  expect(flock(group, 0, 'x')).toBeLessThan(0)
  expect(flock(group, 1, 'x')).toBeGreaterThan(0)
})

test('가까운 이웃과는 간격을 벌리고 떨어진 이웃에게 다가가며 시야 밖은 무시한다', () => {
  for (const axis of ['x', 'y', 'z'] as const) {
    const force = (distance: number) => flock([member(), member({ ...still, [axis]: distance })], 0, axis)
    expect(force(0.02)).toBeLessThan(0)
    expect(force(0.055)).toBeLessThan(0)
    expect(force(0.08)).toBeGreaterThan(0)
    expect(force(0.2)).toBe(0)
  }
  expect(flock([member(), member({ ...still, x: 0.1, z: 0.1 })], 0, 'x')).toBe(0)
})

test('이웃의 진행 방향으로 정렬하고 혼자일 때도 시간과 위상에 따라 탐색한다', () => {
  const neighbor = { ...still, y: 0.08, vz: -0.04 }
  expect(flock([member(), member(neighbor)], 0, 'z')).toBeLessThan(0)
  expect(flock([member()], 0, 'z')).toBe(0)
  const single = member()
  expect(explore(single, 'x', 1, 0, terrain, [])).not.toBe(explore(single, 'x', 0, 0, terrain, []))
  const midwater = { ...still, y: 0.23, z: 0.11 }
  const depth = (phase: number) => explore({ ...member(midwater), phase }, 'z', 1, 0, terrain, [])
  expect(depth(0)).not.toBe(depth(1))
})

test('정지한 두 개체가 완전히 겹치면 크기가 같고 방향이 반대인 힘을 받는다', () => {
  const pair = [member(), member({ ...still })]
  const left = flock(pair, 0, 'x')
  expect(left).toBeLessThan(0)
  expect(flock(pair, 1, 'x')).toBe(-left)
  expect(flock(pair, 1, 'y')).toBe(0)
  expect(flock(pair, 1, 'z')).toBe(0)
})
