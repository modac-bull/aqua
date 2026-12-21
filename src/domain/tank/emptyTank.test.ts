import { expect, test } from 'vitest'
import { createEmptyTank } from './emptyTank'
import { createTerrain } from './terrain'

const input = { id: 'tank-1', name: '  작은 숲  ', preset: 'standard60', waterHeightMm: 330, seed: 42 } as const

test.each([
  ['nano30', 0.30, 0.30, 300, 270, 24.3],
  ['standard60', 0.60, 0.30, 360, 330, 59.4],
  ['wide90', 0.90, 0.45, 450, 420, 170.1],
] as const)('%s의 내부 경계와 수위별 물 용량을 계산한다', (preset, width, depth, heightMm, waterHeightMm, liters) => {
  const create = (mm: number) => createEmptyTank({ ...input, preset, waterHeightMm: mm })
  const { tank, bounds, waterVolumeL } = create(waterHeightMm)
  expect(tank.preset).toBe(preset)
  expect(tank.waterHeightMm).toBe(waterHeightMm)
  expect(bounds).toEqual({
    left: -width / 2, right: width / 2, back: -depth / 2, front: depth / 2,
    bottom: 0, top: heightMm / 1000, surface: waterHeightMm / 1000,
  })
  expect(waterVolumeL).toBeCloseTo(liters, 10)
  expect(create(1).waterVolumeL).toBeCloseTo(width * depth, 10)
  expect(create(heightMm - 1).waterVolumeL).toBeGreaterThan(0)
  expect(() => create(heightMm)).toThrow(RangeError)
  expect(() => create(heightMm + 1)).toThrow(RangeError)
})

test('공백을 다듬고 매번 독립된 평평한 바닥과 빈 목록을 만든다', () => {
  const { tank, bounds } = createEmptyTank(input)
  expect(tank).toEqual({
    ...input, name: '작은 숲', hardscape: [], plants: [], fish: [],
    terrain: { cols: 2, rows: 2, heightMm: [0, 0, 0, 0], substrate: ['sand', 'sand', 'sand', 'sand'] },
  })
  expect(createTerrain(tank.terrain, bounds).heightAt(0, 0)).toBe(0)
  const other = createEmptyTank(input).tank
  expect(other).toEqual(tank)
  expect(other.terrain.heightMm).not.toBe(tank.terrain.heightMm)
  expect(other.terrain.substrate).not.toBe(tank.terrain.substrate)
  for (const key of ['hardscape', 'plants', 'fish'] as const) expect(other[key]).not.toBe(tank[key])
})

test('최대 길이 ID와 이름, seed 양 끝값을 보존한다', () => {
  const id = 'A_0-'.repeat(16)
  const name = '🐟'.repeat(60)
  for (const seed of [0, 0xffffffff]) {
    expect(createEmptyTank({ ...input, id, name, seed }).tank).toMatchObject({ id, name, seed })
  }
})

test.each(['', ' \t\n　', '🐟'.repeat(61)])('잘못된 이름을 거부한다 (%s)', name => {
  expect(() => createEmptyTank({ ...input, name })).toThrow(RangeError)
})

test.each([-1, 0, 0.5, 330.5, NaN, Infinity, 390])('잘못된 수위 %smm를 거부한다', waterHeightMm => {
  expect(() => createEmptyTank({ ...input, waterHeightMm })).toThrow(RangeError)
})

test.each(['unknown', 'constructor', '__proto__'])('지원하지 않는 규격을 거부한다 (%s)', preset => {
  // @ts-expect-error 타입 검사 없이 호출해도 잘못된 규격을 거부해야 한다.
  expect(() => createEmptyTank({ ...input, preset })).toThrow(RangeError)
})

test.each([
  { id: '' }, { id: 'bad id' }, { id: 'a'.repeat(65) },
  { seed: -1 }, { seed: 0.5 }, { seed: 0x100000000 }, { seed: NaN },
])('계약 범위를 벗어난 ID와 seed를 거부한다 (%j)', change => {
  expect(() => createEmptyTank({ ...input, ...change })).toThrow(RangeError)
})
