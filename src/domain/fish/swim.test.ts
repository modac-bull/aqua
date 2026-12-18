import { expect, test } from 'vitest'
import { advancePose } from './swim'

const initial = { yaw: 0, pitch: 0, phase: 0, amplitude: 0, bend: 0 }
const dt = 1 / 30

test('실제 속력이 커질수록 꼬리의 진폭과 진동수가 커진다', () => {
  const slow = { ...initial }
  const fast = { ...initial }
  for (let i = 0; i < 30; i++) {
    advancePose(slow, 0.02, 0, 0, dt)
    advancePose(fast, 0.09, 0, 0, dt)
  }
  expect(fast.phase).toBeGreaterThan(slow.phase)
  expect(fast.amplitude).toBeGreaterThan(slow.amplitude)
  expect(fast.bend).toBe(0)
})

test('회전 경계를 최단 방향으로 지나며 꼬리는 머리보다 늦게 따라온다', () => {
  const pose = { ...initial, yaw: Math.PI - 0.02 }
  advancePose(pose, -0.1, 0.02, 0.004, dt)
  expect(pose.yaw).toBeGreaterThan(Math.PI)
  expect(pose.yaw).toBeLessThan(Math.PI + 0.05)
  expect(pose.pitch).toBeGreaterThan(0)
  expect(pose.bend).toBeLessThan(0)
})

test('급정지와 미세한 떨림에는 자세를 유지하고 반대 방향으로 재출발해도 회전량을 제한한다', () => {
  const pose = { ...initial, yaw: -1, pitch: 0.1 }
  for (let i = 0; i < 30; i++) advancePose(pose, 0, 0.02, 0.08, dt)
  const moving = { ...pose }
  for (let i = 0; i < 30; i++) advancePose(pose, 0, 0, 0, dt)
  advancePose(pose, 1e-8, 0, -1e-8, dt)
  expect(pose.yaw).toBe(moving.yaw)
  expect(pose.pitch).toBe(moving.pitch)
  expect(pose.phase).toBeGreaterThan(moving.phase)
  expect(pose.amplitude).toBeLessThan(moving.amplitude)
  advancePose(pose, 0, -0.02, -0.08, dt)
  expect(Math.abs(pose.yaw - moving.yaw)).toBeCloseTo(3 * dt)
  expect(Math.abs(pose.pitch - moving.pitch)).toBeCloseTo(dt)
})

test('수직 속도에서는 수평 방향을 유지하고 잘못된 속도와 시간은 버린다', () => {
  const pose = { ...initial, yaw: 2 }
  advancePose(pose, 0, -0.04, 0, dt)
  expect(pose.yaw).toBe(2)
  expect(pose.pitch).toBeLessThan(0)
  const before = { ...pose }
  advancePose(pose, NaN, 0, 0, dt)
  for (const seconds of [0, -1, Infinity, NaN]) advancePose(pose, 1, 0, 0, seconds)
  expect(pose).toEqual(before)
})
