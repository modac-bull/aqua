import { expect, test } from 'vitest'
import { explore, flock } from './steering'

const still = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 }

test('가까운 이웃과는 간격을 벌리고 떨어진 이웃에게 다가가며 시야 밖은 무시한다', () => {
  for (const axis of ['x', 'y', 'z'] as const) {
    const force = (distance: number) => flock([still, { ...still, [axis]: distance }], 0, axis)
    expect(force(0.02)).toBeLessThan(0)
    expect(force(0.055)).toBeLessThan(0)
    expect(force(0.08)).toBeGreaterThan(0)
    expect(force(0.2)).toBe(0)
  }
  expect(flock([still, { ...still, x: 0.1, z: 0.1 }], 0, 'x')).toBe(0)
})

test('이웃의 진행 방향으로 정렬하고 혼자일 때도 시간과 위상에 따라 탐색한다', () => {
  const neighbor = { ...still, y: 0.08, vz: -0.04 }
  expect(flock([still, neighbor], 0, 'z')).toBeLessThan(0)
  expect(flock([still], 0, 'z')).toBe(0)
  expect(explore(still, 'x', 1, 0, 0)).not.toBe(explore(still, 'x', 0, 0, 0))
  const midwater = { ...still, y: 0.23, z: 0.11 }
  expect(explore(midwater, 'z', 1, 0, 0)).not.toBe(explore(midwater, 'z', 1, 1, 0))
})

test('정지한 두 개체가 완전히 겹치면 크기가 같고 방향이 반대인 힘을 받는다', () => {
  const pair = [still, { ...still }]
  const left = flock(pair, 0, 'x')
  expect(left).toBeLessThan(0)
  expect(flock(pair, 1, 'x')).toBe(-left)
  expect(flock(pair, 1, 'y')).toBe(0)
  expect(flock(pair, 1, 'z')).toBe(0)
})
