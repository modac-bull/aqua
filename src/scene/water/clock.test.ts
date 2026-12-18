import { expect, test } from 'vitest'
import { createWaterClock } from './clock'

test.each([60, 90, 120, 144])('%dHz에서 상한별로 1초간 목표 횟수를 요청하고 같은 위상에 도달한다', hz => {
  for (const fps of [20, 30, 60] as const) {
    const clock = createWaterClock()
    clock.setFrameRate(fps)
    let requests = 0
    for (let i = 0; i <= hz; i++) {
      if (clock.tick(1000 * i / hz)) {
        requests++
        clock.advance()
      }
    }
    expect(requests).toBe(fps)
    expect(clock.phase.value).toBeCloseTo(2 * Math.PI / 60, 8)
  }
})

test('기본 30 FPS에서 상한을 바꾸면 직전 렌더부터 새 간격으로 위상과 유영 시간을 이어간다', () => {
  const advances: number[] = []
  const clock = createWaterClock(ms => advances.push(ms))
  clock.tick(0)
  expect(clock.tick(33)).toBe(false)
  expect(clock.tick(40)).toBe(true)
  clock.advance()
  clock.setFrameRate(20)
  expect(clock.tick(89)).toBe(false)
  expect(clock.tick(90)).toBe(true)
  clock.advance()
  clock.setFrameRate(60)
  expect(clock.tick(106)).toBe(false)
  expect(clock.tick(107)).toBe(true)
  clock.advance()
  expect(advances).toEqual([40, 50, 17])
  expect(clock.phase.value).toBeCloseTo(107 / 60_000 * 2 * Math.PI, 8)
})

test('잘못된 시각과 숨김 시간은 무시하고 긴 지연에도 한 번만 갱신한다', () => {
  const clock = createWaterClock()
  expect(clock.tick(NaN)).toBe(false)
  expect(clock.tick(100)).toBe(false)
  expect(clock.tick(90)).toBe(false)
  expect(clock.tick(500)).toBe(true)
  clock.advance()
  expect(clock.tick(500)).toBe(false)
  expect(clock.phase.value).toBeCloseTo(2 * Math.PI / 600, 8)
  const before = clock.phase.value
  clock.suspend()
  expect(clock.tick(100_000)).toBe(false)
  expect(clock.phase.value).toBe(before)
  expect(clock.tick(100_050)).toBe(true)
  clock.advance()
  expect(clock.phase.value).toBeCloseTo(before + 2 * Math.PI / 1200, 8)
})

test('렌더 직전 숨기면 예약을 버리고 복귀 후 첫 구간을 한 번만 반영한다', () => {
  const advances: number[] = []
  const clock = createWaterClock(ms => advances.push(ms))
  clock.tick(0)
  expect(clock.tick(50)).toBe(true)
  clock.suspend()
  clock.advance()
  expect(clock.phase.value).toBe(0)
  expect(clock.tick(300_000)).toBe(false)
  expect(clock.tick(300_040)).toBe(true)
  clock.advance()
  clock.advance()
  expect(advances).toEqual([40])
})

test('60초 주기가 넘어가면 원래 위상에서 이어진다', () => {
  const clock = createWaterClock()
  for (let i = 0; i <= 1800; i++) {
    if (clock.tick(1000 * i / 30)) clock.advance()
  }
  expect(clock.phase.value).toBeCloseTo(0, 8)
  clock.tick(60_050)
  clock.advance()
  expect(clock.phase.value).toBeCloseTo(2 * Math.PI / 1200, 8)
})
