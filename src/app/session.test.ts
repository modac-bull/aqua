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
    ...tank.plants,
  ])
  expect(tank.fish).toHaveLength(10)
  for (const fish of tank.fish) {
    expect(fish).toMatchObject({ speciesId: 'neon-tetra', ageSec: 0, satiety: 1, stress: 0 })
  }
  expect(swim.fish.map(fish => fish.id)).toEqual(tank.fish.map(fish => fish.id))
})

function withLeafGrowth(...growth: number[]) {
  const { layout } = quietForest
  return createSession({ ...quietForest, layout: { ...layout, populate(terrain, seed) {
    const contents = layout.populate(terrain, seed)
    const leaves = contents.plants.filter(plant => plant.parentId === 'wood1')
    growth.forEach((value, i) => { leaves[i].growth = value })
    return contents
  } } })
}

test('수초별 성장도는 배치와 함께 복제되고 취소·복원·적용 후에도 유지된다', () => {
  const session = withLeafGrowth(0, 0.5, 1)
  const growth = (parent: string) => session.placements.filter(p => p.parentId === parent).map(p => p.growth)
  expect(growth('wood1')).toEqual([0, 0.5, 1])
  session.beginEdit()
  expect(session.movePlacement('leaf1', 'rock1', [0.01, 0.03, 0])).toBe(true)
  expect(session.placements.find(p => p.id === 'leaf1')?.growth).toBe(0)
  session.cancelEdit()
  expect(growth('wood1')).toEqual([0, 0.5, 1])
  session.beginEdit()
  const copy = session.duplicatePlacement('wood1')!
  expect(growth(copy)).toEqual([0, 0.5, 1])
  session.undo()
  expect(growth(copy)).toEqual([])
  session.redo()
  expect(session.applyEdit()).toBe(true)
  expect(session.snapshot().tank.plants.filter(p => p.parentId === copy).map(p => p.growth)).toEqual([0, 0.5, 1])
})

test('장면을 만들기 전에 범위 밖이거나 유한하지 않은 수초 성장도를 거부한다', () => {
  for (const growth of [-0.01, 1.01, NaN, Infinity]) {
    expect(() => withLeafGrowth(growth)).toThrow(/leaf1.*성장도/)
  }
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

test.each([
  { paused: true, speed: 5 },
  { paused: false, speed: 60 },
] as const)('편집 중에만 유영을 멈추고 취소하면 정지 $paused, 배속 $speed 유지', policy => {
  const session = createSession(quietForest)
  session.setTimePolicy(policy)
  const before = session.snapshot()
  const { swim, terrain, placements } = session
  swim.advance(50)
  const pose = structuredClone(swim.fish)
  session.beginEdit()
  session.beginEdit()
  session.setTimePolicy({ paused: false, speed: 1 })
  expect(session.editing).toBe(true)
  expect(session.timePolicy).toEqual({ paused: true, speed: policy.speed })
  expect(session.terrain).toBe(terrain)
  expect(session.placements).toBe(placements)
  expect(session.snapshot()).toEqual(before)
  swim.advance(5000)
  expect(swim.tick).toBe(1)
  expect(swim.alpha).toBe(0.5)
  expect(swim.fish).toEqual(pose)

  session.cancelEdit()
  session.cancelEdit()
  expect(session.editing).toBe(false)
  expect(session.timePolicy).toEqual(policy)
  expect(session.snapshot()).toEqual(before)
  swim.advance(50)
  expect(swim.tick).toBe(3)
  expect(swim.alpha).toBe(0)
  expect(swim.fish).not.toEqual(pose)
})

test('잘못된 시간 정책을 거부하고 빈 어항의 편집 상태를 다른 세션과 분리한다', () => {
  const session = createSession(empty)
  const other = createSession(empty)
  const before = session.snapshot()
  // @ts-expect-error 외부에서 지원하지 않는 배속을 전달한 경우
  expect(() => session.setTimePolicy({ paused: true, speed: 0 })).toThrow(RangeError)
  // @ts-expect-error 문자열을 정지 상태로 사용할 수 없다.
  expect(() => session.setTimePolicy({ paused: 'false', speed: 10 })).toThrow(RangeError)
  session.beginEdit()
  expect(session.timePolicy.paused).toBe(true)
  expect(other.editing).toBe(false)
  expect(other.timePolicy).toEqual({ paused: false, speed: 1 })
  session.cancelEdit()
  expect(session.snapshot()).toEqual(before)
})
