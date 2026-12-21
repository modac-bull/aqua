import { expect, test } from 'vitest'
import { createSession } from '../application/session'
import { validateSaveV1 } from '../application/validateSave'
import { quietForest } from '../presets/quietForest'
import { quietForestCatalog } from '../presets/quietForestModels'

const empty = { id: 'new', name: '  모래  ', preset: 'nano30', waterHeightMm: 270, seed: 0 } as const

test.each([quietForest, empty])('$name 세션은 1배속으로 시작하고 SaveV1 계약을 만족한다', input => {
  const session = createSession(input)
  const world = session.snapshot()
  expect(world.clock).toEqual({ elapsedSec: 32400, speed: 1, paused: false, remainderMs: 0, offline: 'cap24h' })
  expect(world.care).toEqual({ lightStartMin: 540, lightDurationMin: 480, lightIntensity: 0.8, autoFeed: false, feedAtMin: 600 })
  expect(world.ecosystem).toEqual({ temperatureC: 24, organicMg: 0, nutrientMg: 0, filterCapacityMgPerHour: 8 })
  const save = { schemaVersion: 1, catalogVersion: 1, asOfUnixMs: 0, ...world }
  expect(validateSaveV1(save, quietForestCatalog)).toEqual({ ok: true, value: save })
})

test('고요한 숲은 기준 장면 전체를 보존하고 저장 개체와 배치 및 유영을 연결한다', () => {
  const { snapshot, terrain, placements, swim } = createSession(quietForest)
  const { tank } = snapshot()
  expect(tank).toMatchObject({ name: '고요한 숲', preset: 'standard60', seed: 42, waterHeightMm: 330 })
  expect(tank.terrain).toMatchObject({ cols: 129, rows: 65 })
  expect(terrain.grid).toEqual(tank.terrain)
  expect(tank.hardscape).toHaveLength(9)
  expect(tank.plants).toHaveLength(84)
  expect(tank.plants.every(plant => plant.growth === 0.5)).toBe(true)
  expect(tank.plants.filter(plant => plant.parentId)).toHaveLength(5)
  expect(placements).toEqual([
    ...tank.hardscape.map(({ id, assetId, pose }) => ({ id, assetId, pose, parentId: null })),
    ...tank.plants.map(({ id, assetId, pose, parentId }) => ({ id, assetId, pose, parentId })),
  ])
  expect(tank.fish).toHaveLength(10)
  for (const fish of tank.fish) {
    expect(fish).toMatchObject({ speciesId: 'neon-tetra', ageSec: 0, satiety: 1, stress: 0 })
  }
  expect(swim.fish.map(fish => fish.id)).toEqual(tank.fish.map(fish => fish.id))
})

test.each(['nano30', 'standard60', 'wide90'] as const)('%s 빈 어항에는 배치와 유영 개체가 없다', preset => {
  const { snapshot, placements, swim, terrain } = createSession({ ...empty, preset })
  expect(snapshot().tank).toMatchObject({ ...empty, name: '모래', preset, hardscape: [], plants: [], fish: [] })
  expect(terrain.heightAt(0, 0)).toBe(0)
  expect(terrain.bounds.surface).toBe(0.27)
  expect(placements).toEqual([])
  swim.advance(100)
  expect(swim.fish).toEqual([])
  expect(swim.tick).toBe(0)
})

test('빈 어항은 기존 이름과 수위 검사를 거친다', () => {
  expect(() => createSession({ ...empty, name: '  ' })).toThrow(RangeError)
  expect(() => createSession({ ...empty, waterHeightMm: 300 })).toThrow(RangeError)
})

test.each([quietForest, empty])('$name을 두 번 만들어도 지형과 확정값을 공유하지 않는다', input => {
  const first = createSession(input)
  const second = createSession(input)
  const initial = second.snapshot()
  expect(first.snapshot()).toEqual(initial)
  expect(first.terrain.grid.heightMm).not.toBe(second.terrain.grid.heightMm)
  expect(first.terrain.grid.substrate).not.toBe(second.terrain.grid.substrate)
  expect(first.placements).not.toBe(second.placements)

  const copy = first.snapshot()
  copy.tank.terrain.heightMm[0]++
  copy.tank.fish.length = 0
  copy.clock.speed = 60
  copy.ecosystem.organicMg++
  copy.care.autoFeed = !copy.care.autoFeed
  expect(first.snapshot()).toEqual(initial)
  expect(second.snapshot()).toEqual(initial)
})

test('한 어항의 유영과 복사본의 배치 변경이 다른 어항에 전파되지 않는다', () => {
  const a = createSession(quietForest)
  const b = createSession(quietForest)
  expect(a.placements[0].pose.positionM).not.toBe(b.placements[0].pose.positionM)
  expect(a.placements[9].pose.rotationXYZRad).not.toBe(b.placements[9].pose.rotationXYZRad)
  const saved = a.snapshot()
  saved.tank.hardscape[0].pose.positionM[0] = 0
  saved.tank.plants[0].parentId = null
  saved.tank.fish[0].stress = 1
  const initial = structuredClone(b.swim.fish)
  a.swim.advance(100)
  expect(a.swim.tick).toBe(3)
  expect(a.swim.fish).not.toEqual(initial)
  expect(b.swim.tick).toBe(0)
  expect(b.swim.fish).toEqual(initial)
  expect(a.snapshot()).toEqual(b.snapshot())
  expect(a.snapshot()).not.toEqual(saved)
})
