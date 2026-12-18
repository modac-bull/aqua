import { expect, test } from 'vitest'
import { createRenderWindow } from './renderWindow'

test('시작 직후에는 경과한 시간만 세고 20개 간격의 p95는 19번째 값이다', () => {
  const window = createRenderWindow(500)
  window.record(500)
  expect(window.sample(510)).toEqual({
    activeMs: 10, hiddenMs: 0, frames: 1, hiddenFrames: 0, p95Ms: null,
  })
  window.record(600)
  for (let i = 1; i <= 19; i++) window.record(600 + i * 10)
  expect(window.sample(790)).toEqual({
    activeMs: 290, hiddenMs: 0, frames: 21, hiddenFrames: 0, p95Ms: 10,
  })
})

test('직전 60초의 시작점에 걸친 렌더와 그 간격은 제외한다', () => {
  const window = createRenderWindow(0)
  window.record(100)
  window.record(200)
  window.record(210)
  expect(window.sample(60_099).p95Ms).toBe(100)
  expect(window.sample(60_100)).toEqual({
    activeMs: 60_000, hiddenMs: 0, frames: 2, hiddenFrames: 0, p95Ms: 10,
  })
  window.record(300_000)
  expect(window.sample(300_000)).toEqual({
    activeMs: 60_000, hiddenMs: 0, frames: 1, hiddenFrames: 0, p95Ms: null,
  })
})

test('숨김 중 시간과 렌더를 분리하고 중복 알림은 간격을 끊지 않는다', () => {
  const window = createRenderWindow(0)
  window.record(10)
  window.setVisible(true, 20)
  window.record(30)
  window.setVisible(false, 40)
  window.record(40)
  window.setVisible(false, 60)
  window.record(200)
  window.setVisible(true, 200)
  window.record(200)
  window.record(210)
  window.setVisible(false, 220)
  expect(window.sample(250)).toEqual({
    activeMs: 60, hiddenMs: 190, frames: 4, hiddenFrames: 2, p95Ms: 20,
  })
  expect(window.sample(60_100)).toEqual({
    activeMs: 20, hiddenMs: 59_980, frames: 2, hiddenFrames: 1, p95Ms: 10,
  })
  window.setVisible(true, 300_000)
  expect(window.sample(300_000)).toEqual({
    activeMs: 0, hiddenMs: 60_000, frames: 0, hiddenFrames: 0, p95Ms: null,
  })
})

test('같은 시각이라도 렌더 호출을 각각 세고 숨김과 복귀 경계를 지킨다', () => {
  const window = createRenderWindow(0)
  window.record(10)
  window.setVisible(false, 10)
  window.record(10)
  window.setVisible(true, 10)
  window.record(10)
  expect(window.sample(10).p95Ms).toBeNull()
  window.record(10)
  expect(window.sample(10)).toEqual({
    activeMs: 10, hiddenMs: 0, frames: 3, hiddenFrames: 1, p95Ms: 0,
  })
})

test('시작 시각을 검증하고 이후 유한하지 않거나 거꾸로 간 시각은 무시한다', () => {
  expect(() => createRenderWindow(NaN)).toThrow(RangeError)
  const window = createRenderWindow(10)
  window.record(20)
  window.record(NaN)
  window.record(19)
  window.setVisible(false, Infinity)
  window.setVisible(false, 10)
  window.record(40)
  expect(window.sample(NaN)).toEqual({
    activeMs: 30, hiddenMs: 0, frames: 2, hiddenFrames: 0, p95Ms: 20,
  })
  expect(window.sample(0)).toEqual(window.sample(40))
})
