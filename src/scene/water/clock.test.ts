import { expect, test } from 'vitest'
import { createWaterClock } from './clock'

test.each([60, 90, 120, 144])('%dHz에서도 1초에 30회 요청하고 같은 위상에 도달한다', hz => {
  const clock = createWaterClock()
  let requests = 0
  for (let i = 0; i <= hz; i++) {
    if (clock.tick(1000 * i / hz)) requests++
  }
  expect(requests).toBe(30)
  expect(clock.phase.value).toBeCloseTo(2 * Math.PI / 60)
})

test('잘못된 시각과 숨김 시간은 무시하고 긴 지연에도 한 번만 갱신한다', () => {
  const clock = createWaterClock()
  expect(clock.tick(NaN)).toBe(false)
  expect(clock.tick(100)).toBe(false)
  expect(clock.tick(90)).toBe(false)
  expect(clock.tick(500)).toBe(true)
  expect(clock.tick(500)).toBe(false)
  expect(clock.phase.value).toBeCloseTo(2 * Math.PI / 600, 8)
  const before = clock.phase.value
  clock.suspend()
  expect(clock.tick(100_000)).toBe(false)
  expect(clock.phase.value).toBe(before)
  expect(clock.tick(100_050)).toBe(true)
  expect(clock.phase.value).toBeCloseTo(before + 2 * Math.PI / 1200, 8)
})

test('60초 주기가 넘어가면 원래 위상에서 이어진다', () => {
  const clock = createWaterClock()
  for (let i = 0; i <= 1800; i++) clock.tick(1000 * i / 30)
  expect(clock.phase.value).toBeCloseTo(0, 8)
  clock.tick(60_050)
  expect(clock.phase.value).toBeCloseTo(2 * Math.PI / 1200, 8)
})
