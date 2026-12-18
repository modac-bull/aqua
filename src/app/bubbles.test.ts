import { InstancedMesh } from 'three'
import { expect, test } from 'vitest'
import { tankBounds } from '../domain/tank/dimensions'
import { createTerrain } from '../domain/tank/terrain'
import { quietForestSeed, quietForestTank, quietForestTerrain } from '../presets/quietForest'
import { bubbleCount, createBubbleMotion } from '../scene/water/bubbleMotion'
import { createWaterClock } from '../scene/water/clock'

const tank = tankBounds(quietForestTank)
const terrain = createTerrain(quietForestTerrain(quietForestSeed), tank)

test('두 주기 동안 기포 전체가 수면을 넘지 않고 같은 버퍼의 모든 자리를 재사용한다', () => {
  const mesh = new InstancedMesh(undefined, undefined, bubbleCount)
  const update = createBubbleMotion(terrain)
  const buffer = mesh.instanceMatrix.array
  const previous = new Float32Array(bubbleCount)
  const resets = new Uint32Array(bubbleCount)
  let highest = 0
  for (let frame = 0; frame <= 3600; frame++) {
    update(mesh, (frame % 1800) / 1800 * 2 * Math.PI)
    for (let i = 0; i < bubbleCount; i++) {
      const offset = i * 16
      const y = buffer[offset + 13]
      const radius = buffer[offset + 5] / 2
      highest = Math.max(highest, y + radius)
      if (y < previous[i]) {
        expect(previous[i]).toBeGreaterThan(tank.surface - 0.006)
        expect(y).toBeLessThan(0.15)
        resets[i]++
      }
      previous[i] = y
    }
  }
  expect(highest).toBeCloseTo(tank.surface, 6)
  expect(Math.min(...resets)).toBeGreaterThanOrEqual(2)
  expect(mesh.instanceMatrix.array).toBe(buffer)
  expect(buffer.length).toBe(16 * bubbleCount)
})

test('유효하지 않은 시각과 탭 숨김 중에는 기포 위치가 바뀌지 않는다', () => {
  const mesh = new InstancedMesh(undefined, undefined, bubbleCount)
  const update = createBubbleMotion(terrain)
  const clock = createWaterClock()
  clock.tick(0)
  clock.tick(50)
  clock.advance()
  update(mesh, clock.phase.value)
  const before = mesh.instanceMatrix.array.slice()
  clock.tick(NaN)
  clock.suspend()
  clock.tick(90_000)
  update(mesh, clock.phase.value)
  expect(mesh.instanceMatrix.array).toEqual(before)
  clock.tick(90_050)
  clock.advance()
  update(mesh, clock.phase.value)
  expect(mesh.instanceMatrix.array).not.toEqual(before)
})
