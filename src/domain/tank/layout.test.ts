import { expect, test } from 'vitest'
import { tankBounds } from './dimensions'
import { checkLayout } from './layout'
import { createTerrain } from './terrain'

const bounds = tankBounds({ width: 0.6, depth: 0.3, height: 0.36, waterHeight: 0.33 })
const flat = createTerrain({
  cols: 2, rows: 2, heightMm: [30, 30, 30, 30], substrate: Array(4).fill('soil'),
}, bounds)
const rock = { id: 'rock1', x: 0, y: 0.1, z: 0, radius: 0.03, volumeL: 0.1 }

test('모서리와 중앙의 면적 가중치를 반영해 수위 아래의 물 용량을 L로 구한다', () => {
  const terrain = createTerrain({
    cols: 3, rows: 3, heightMm: [40, 0, 0, 0, 80, 0, 0, 0, 0], substrate: Array(9).fill('sand'),
  }, bounds)
  // 총 59.4L에서 모서리 0.45L, 중앙 3.6L를 뺀다.
  const result = checkLayout(terrain, [])
  expect(result.ok).toBe(true)
  if (result.ok) expect(result.waterVolumeL).toBeCloseTo(55.35, 10)
})

test.each([
  ['x', -0.27, 'left'], ['x', 0.27, 'right'], ['z', -0.12, 'back'], ['z', 0.12, 'front'],
  ['y', 0.03, 'bottom'], ['y', 0.33, 'top'],
] as const)('충돌체가 %s=%d에서 유리에 닿을 수 있지만 %s 밖으로 1mm 나오면 해당 개체를 알린다', (axis, center, side) => {
  const touching = { ...rock, id: 'second', [axis]: center }
  expect(checkLayout(flat, [rock, touching]).ok).toBe(true)
  const beyond = center + (side === 'bottom' || center < 0 ? -0.001 : 0.001)
  expect(checkLayout(flat, [rock, { ...touching, [axis]: beyond }])).toEqual({
    ok: false, reason: 'bounds', id: 'second', side,
  })
})

test.each([[0.3, 53.9968], [0.33, 53.9984], [0.335, 53.9995], [0.35, 54]])(
  '구 중심 높이 %dm에서 수면에 잠긴 부분만 차감한다', (y, expected) => {
    const result = checkLayout(flat, [{ ...rock, y, radius: 0.01, volumeL: 0.0032 }])
    expect(result.ok).toBe(true)
    if (result.ok) expect(result.waterVolumeL).toBeCloseTo(expected, 10)
  },
)

test.each([0, 0.001])('물 용량을 다 쓰고 돌마다 %dL가 더 필요하면 적용을 거부한다', extra => {
  const stones = Array.from({ length: 128 }, (_, i) => ({
    ...rock, id: String(i), radius: 0.055, volumeL: 0.421875 + extra,
  }))
  expect(checkLayout(flat, stones)).toEqual({ ok: false, reason: 'volume' })
})

test('물이 남아도 수면과 바닥 사이에 지름 44mm의 물고기가 움직일 여유가 없으면 막는다', () => {
  const shallow = (mm: number) => createTerrain({ ...flat.grid, heightMm: Array(4).fill(mm) }, bounds)
  expect(checkLayout(shallow(287), [])).toEqual({ ok: false, reason: 'swim' })
  expect(checkLayout(shallow(286), [])).toEqual({ ok: false, reason: 'swim' })
  expect(checkLayout(shallow(285), []).ok).toBe(true)
})

test('수면과 바닥이 정확히 44mm 떨어진 경우 수위에 따른 반올림 차이로 판정이 바뀌지 않는다', () => {
  const touching = createTerrain({ ...flat.grid, heightMm: [6, 6, 6, 6] }, { ...bounds, surface: 0.05 })
  expect(checkLayout(touching, [])).toEqual({ ok: false, reason: 'swim' })
})

test('2×2 지형의 모서리 하나가 수면까지 올라와도 반대편에 남은 공간을 찾는다', () => {
  const slope = createTerrain({ ...flat.grid, heightMm: [329, 0, 0, 0] }, bounds)
  expect(checkLayout(slope, []).ok).toBe(true)
})

test('수면과 바닥을 막은 구 사이의 빈 높이를 찾고 그 틈까지 닫히면 거부한다', () => {
  const narrow = createTerrain({ ...flat.grid, heightMm: [0, 0, 0, 0] },
    tankBounds({ width: 0.06, depth: 0.06, height: 0.18, waterHeight: 0.16 }))
  const bottom = { ...rock, radius: 0.026, y: 0.03, volumeL: 0.04 }
  const top = { ...bottom, id: 'top', y: 0.13 }
  expect(checkLayout(narrow, [top, bottom]).ok).toBe(true)
  expect(checkLayout(narrow, [bottom, { ...top, y: 0.12 }])).toEqual({ ok: false, reason: 'swim' })
})

test('수조 중심에서 2mm 비껴난 48mm 통로를 찾고 양쪽이 좁혀지면 거부한다', () => {
  const channel = createTerrain({ ...flat.grid, heightMm: [0, 0, 0, 0] },
    tankBounds({ width: 0.108, depth: 0.05, height: 0.06, waterHeight: 0.047 }))
  const walls = (gap: number) => [-1, 1].map(side => ({
    id: String(side), x: 0.002 + side * (gap / 2 + 0.014), y: 0.0235, z: 0, radius: 0.014, volumeL: 0.01,
  }))
  expect(checkLayout(channel, walls(0.048)).ok).toBe(true)
  expect(checkLayout(channel, walls(0.044))).toEqual({ ok: false, reason: 'swim' })
})
