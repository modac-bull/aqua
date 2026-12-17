import { expect, test } from 'vitest'
import { tankBounds } from '../domain/tank/dimensions'
import { quietForestTank } from './quietForest'

test('바닥 중심이 원점이고 앞 유리가 +Z, 수면은 상단에서 3cm 아래다', () => {
  const bounds = tankBounds(quietForestTank)
  expect(bounds).toEqual({
    left: -0.30, right: 0.30,
    bottom: 0, top: 0.36,
    back: -0.15, front: 0.15,
    surface: 0.33,
  })
  expect(bounds.top - bounds.surface).toBeCloseTo(0.03)
})

test.each([
  { width: 0 }, { depth: -1 }, { height: Infinity },
  { waterHeight: NaN }, { waterHeight: 0 }, { waterHeight: 0.36 }, { waterHeight: 0.37 },
])('잘못된 수조 치수나 수위를 거부한다 %o', change => {
  expect(() => tankBounds({ ...quietForestTank, ...change })).toThrow(RangeError)
})
