import { expect, test } from 'vitest'
import { createSession } from '../application/session'
import { validateSaveV1 } from '../application/validateSave'
import schema from '../contracts/save-v1.schema.json'
import { quietForest } from '../presets/quietForest'

function populated() {
  const { layout } = quietForest
  return createSession({
    ...quietForest,
    layout: { ...layout, populate(terrain, seed) {
      const contents = layout.populate(terrain, seed)
      contents.fish.forEach((fish, i) => {
        fish.ageSec = 86400 * i
        fish.satiety = i / 10
        fish.stress = 1 - i / 10
      })
      return contents
    } },
  })
}

test('중간 개체를 삭제·복원해도 다른 물고기의 나이·포만감·스트레스와 순서가 유지된다', () => {
  const session = populated()
  const before = session.snapshot()
  const rest = before.tank.fish.filter(fish => fish.id !== 'f4')
  expect(session.deleteFish('f4')).toBe(false)
  session.beginEdit()
  expect(session.deleteFish('f4')).toBe(true)
  expect(session.fish).toEqual(rest)
  expect(session.snapshot()).toEqual(before)
  expect(session.undo()).toBe(true)
  expect(session.fish).toEqual(before.tank.fish)
  expect(session.redo()).toBe(true)
  expect(session.fish).toEqual(rest)
  expect(session.applyEdit()).toBe(true)
  expect(session.snapshot().tank.fish).toEqual(rest)
  expect(session.canUndo).toBe(false)
  session.beginEdit()
  expect(session.addFish('neon-tetra', 1)).toBe(true)
  expect(session.fish.at(-1)?.id).not.toBe('f4')
  session.cancelEdit()
  expect(session.snapshot().tank.fish).toEqual(rest)
})

test('수량 추가는 명령 한 건이며 취소·분기·복제 후에도 ID를 공유하지 않는다', () => {
  const session = populated()
  const before = session.snapshot()
  expect(session.addFish('neon-tetra', 2)).toBe(false)
  session.beginEdit()
  expect(session.addFish('neon-tetra', 3)).toBe(true)
  const added = session.fish.slice(-3)
  expect(session.fish).toHaveLength(13)
  for (const fish of added) {
    expect(fish).toMatchObject({ speciesId: 'neon-tetra', ageSec: 0, satiety: 1, stress: 0 })
  }
  expect(session.undo()).toBe(true)
  expect(session.fish).toEqual(before.tank.fish)
  expect(session.canUndo).toBe(false)
  expect(session.redo()).toBe(true)
  expect(session.fish.slice(-3)).toEqual(added)
  session.undo()
  const copy = session.duplicatePlacement('leaf1')
  expect(copy).toBeTruthy()
  expect(session.addFish('neon-tetra', 2)).toBe(true)
  expect(session.canRedo).toBe(false)
  const all = [...session.placements, ...session.fish, ...added].map(item => item.id)
  expect(new Set(all).size).toBe(all.length)
  session.cancelEdit()
  expect(session.fish).toEqual(before.tank.fish)
  expect(session.snapshot()).toEqual(before)
})

test('빈 어항의 추가 한도는 SaveV1과 일치하고 잘못된 수량·어종은 초안과 이력을 바꾸지 않는다', () => {
  const catalog = new Map(quietForest.catalog)
  catalog.set('guppy', { id: 'guppy', kind: 'fish', url: null })
  catalog.delete('corydoras')
  const session = createSession({
    id: 'f1', name: '빈 어항', preset: 'nano30', waterHeightMm: 270, seed: 0, catalog,
  })
  const limit = schema.$defs.tank.properties.fish.maxItems
  session.beginEdit()
  for (const n of [-1, 0, 0.1, NaN, Infinity, limit + 1]) expect(session.addFish('neon-tetra', n)).toBe(false)
  expect(session.addFish('guppy', 1)).toBe(false)
  expect(session.addFish('corydoras', 1)).toBe(false)
  // @ts-expect-error 어종이 아닌 ID를 받는 경우
  expect(session.addFish('wood-a', 1)).toBe(false)
  expect(session.fish).toEqual([])
  expect(session.canUndo).toBe(false)
  expect(session.addFish('neon-tetra', limit)).toBe(true)
  expect(session.fish).toHaveLength(limit)
  expect(session.fish.some(f => f.id === 'f1')).toBe(false)
  expect(session.addFish('neon-tetra', 1)).toBe(false)
  expect(session.deleteFish('missing')).toBe(false)
  session.undo()
  expect(session.fish).toEqual([])
  expect(session.addFish('neon-tetra', 2.5)).toBe(false)
  expect(session.redo()).toBe(true)
  expect(session.applyEdit()).toBe(true)
  const save = { schemaVersion: 1, catalogVersion: 1, asOfUnixMs: 0, ...session.snapshot() }
  expect(save.tank.fish).toHaveLength(limit)
  expect(validateSaveV1(save, session.catalog).ok).toBe(true)
})

test('삭제·복원과 새 개체 추가는 기존 유영 버퍼와 보간 시각을 유지한다', () => {
  const session = populated()
  const { swim } = session
  swim.advance(50)
  const original = swim.fish.slice()
  const before = structuredClone(original)
  session.beginEdit()
  session.deleteFish('f4')
  expect(swim.fish).toEqual(before.filter(f => f.id !== 'f4'))
  expect(swim.fish[3]).toBe(original[4])
  session.undo()
  expect(swim.fish[3]).toBe(original[3])
  session.redo()
  session.addFish('neon-tetra', 2)
  expect(swim.fish.map(f => f.id)).toEqual(session.fish.map(f => f.id))
  const preview = structuredClone(swim.fish)
  swim.advance(300)
  session.undo()
  session.redo()
  expect(swim.fish).toEqual(preview)
  session.cancelEdit()
  expect(swim.fish).toEqual(before)
  session.beginEdit()
  session.deleteFish('f4')
  session.addFish('neon-tetra', 2)
  expect(session.applyEdit()).toBe(true)
  expect(swim.fish.slice(0, 9)).toEqual(before.filter(f => f.id !== 'f4'))
  expect(swim.fish.map(f => f.id)).toEqual(session.snapshot().tank.fish.map(f => f.id))
  expect(swim.tick).toBe(1)
  expect(swim.alpha).toBe(0.5)
  const poses = structuredClone(swim.fish)
  swim.advance(34)
  for (const [i, fish] of swim.fish.entries()) {
    expect(fish.previous).toEqual(poses[i].current)
    expect(fish.current).not.toEqual(fish.previous)
  }
})

test('프리셋의 개체 수량·ID·생체값이 저장 범위를 벗어나면 세션을 만들지 않는다', () => {
  const { layout } = quietForest
  const terrain = createSession(quietForest).terrain
  const contents = layout.populate(terrain, quietForest.seed)
  const start = () => createSession({ ...quietForest, layout: { ...layout, populate: () => contents } })
  const first = contents.fish[0]
  for (const invalid of [
    { ageSec: -1 }, { ageSec: 1.5 }, { ageSec: 2 ** 53 }, { satiety: 1.1 }, { satiety: NaN },
    { stress: -0.1 }, { stress: Infinity }, { id: 'f2' }, { id: 'wood1' }, { id: '' },
  ]) {
    contents.fish[0] = { ...first, ...invalid }
    expect(start).toThrow(RangeError)
  }
  contents.fish[0] = { ...first, ageSec: Number.MAX_SAFE_INTEGER, satiety: 0, stress: 1 }
  expect(start().fish[0]).toEqual(contents.fish[0])
  contents.fish = Array.from({ length: 129 }, (_, i) => ({ ...first, id: 'fish' + i }))
  expect(start).toThrow(RangeError)
})

test('추가 개체의 꼬리 위상은 분산되고 ID와 seed가 같으면 목록 순서와 무관하게 초기 자세가 같다', () => {
  const session = createSession(quietForest)
  session.beginEdit()
  session.addFish('neon-tetra', 10)
  const added = session.swim.fish.slice(10)
  expect(new Set(added.map(fish => Math.floor(fish.phase / (Math.PI / 2)))).size).toBe(4)
  const { layout } = quietForest
  const other = createSession({
    ...quietForest,
    layout: { ...layout, populate(terrain, seed) {
      return { ...layout.populate(terrain, seed), fish: session.fish.slice().reverse() }
    } },
  })
  expect(other.swim.fish).toEqual(session.swim.fish.slice().reverse())
})

test('추가한 물고기는 편집 도중 바뀐 지형 위에서 시작하고 적용 후에도 유영할 수 있다', () => {
  const session = createSession({
    id: 'shallow', name: '모래', preset: 'nano30', waterHeightMm: 100, seed: 0, catalog: quietForest.catalog,
  })
  session.beginEdit()
  const stroke = session.beginTerrainStroke({ tool: 'raise', radiusMm: 30 })!
  for (const x of [-0.15, 0.15]) for (const z of [-0.15, 0.15]) stroke.paint(x, z)
  expect(stroke.patch.cells).toHaveLength(4)
  for (const cell of stroke.patch.cells) cell.after.heightMm = 55
  expect(session.paintTerrain(stroke.patch)).toBe(true)
  expect(session.addFish('neon-tetra', 15)).toBe(true)
  for (const { current } of session.swim.fish) {
    expect(current.y).toBeGreaterThanOrEqual(session.terrain.heightAt(current.x, current.z) + session.swim.radius - 1e-9)
  }
  expect(session.applyEdit()).toBe(true)
  session.swim.advance(100)
  expect(session.swim.tick).toBe(3)
})

test('배치가 잘못되면 물고기 추가와 적용을 거부하고 수정할 때까지 초안과 확정본을 보존한다', () => {
  const session = populated()
  const before = session.snapshot()
  session.beginEdit()
  expect(session.addFish('neon-tetra', 3)).toBe(true)
  const added = session.fish
  const poses = structuredClone(session.swim.fish)
  expect(session.rotatePlacement('wood1', Math.PI / 4)).toBe(true)
  expect(session.addFish('neon-tetra', 1)).toBe(false)
  expect(session.applyEdit()).toBe(false)
  expect(session.snapshot()).toEqual(before)
  expect(session.fish).toBe(added)
  expect(session.swim.fish).toEqual(poses)
  expect(session.deleteFish('f4')).toBe(true)
  expect(session.undo()).toBe(true)
  expect(session.undo()).toBe(true)
  expect(session.applyEdit()).toBe(true)
  expect(session.snapshot().tank.fish).toEqual(added)
  expect(session.swim.fish).toEqual(poses)
})
