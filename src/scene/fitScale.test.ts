import { expect, test } from 'vitest'
import { fitScale } from './fitScale'

const bounds = { width: 4, height: 2 }

test.each([
  [12, 4, 2],
  [6, 8, 1.5],
  [2, 1, 0.5],
])('뷰가 %d × %d이면 양쪽 축에 맞춰 균일하게 조정한다', (width, height, scale) => {
  expect(fitScale({ width, height }, bounds)).toBe(scale)
})

test.each([0, -1, NaN, Infinity])('크기가 %s인 경우 그리지 않는다', value => {
  expect(fitScale({ width: value, height: 2 }, bounds)).toBe(0)
  expect(fitScale(bounds, { width: 4, height: value })).toBe(0)
})
