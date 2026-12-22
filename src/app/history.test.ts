import { expect, test } from 'vitest'
import { createSession } from '../application/session'
import { validateSaveV1 } from '../application/validateSave'
import { quietForest } from '../presets/quietForest'
import { quietForestCatalog } from '../presets/quietForestModels'

test('부모와 떨어져 있는 부착 수초들을 한 번에 삭제하고 원래 순서와 ID로 복원한다', () => {
  const session = createSession(quietForest)
  expect(session.undo()).toBe(false)
  expect(session.redo()).toBe(false)
  session.beginEdit()
  const original = session.placements
  expect(session.movePlacement('leaf2', 'rock1', [0, 0.02, 0])).toBe(true)
  const moved = session.placements
  expect(session.deletePlacement('wood1')).toBe(true)
  const deleted = moved.filter(item => !['wood1', 'leaf1', 'leaf3'].includes(item.id))
  expect(session.placements).toEqual(deleted)
  expect(session.undo()).toBe(true)
  expect(session.placements).toEqual(moved)
  expect(session.undo()).toBe(true)
  expect(session.placements).toEqual(original)
  expect(session.canUndo).toBe(false)
  expect(session.redo()).toBe(true)
  expect(session.redo()).toBe(true)
  expect(session.placements).toEqual(deleted)
  expect(session.canRedo).toBe(false)
})

test('복제와 변환을 같은 ID로 다시 실행하며 유효한 새 명령만 미래 이력을 비운다', () => {
  const session = createSession(quietForest)
  session.beginEdit()
  const copy = session.duplicatePlacement('wood1')!
  const family = session.placements
  expect(session.scalePlacement(copy, 0.7)).toBe(true)
  const scaled = session.placements
  expect(session.undo()).toBe(true)
  expect(session.placements).toEqual(family)
  expect(session.undo()).toBe(true)
  expect(session.placements).toHaveLength(93)
  expect(session.scalePlacement('wood1', 1)).toBe(false)
  expect(session.deletePlacement(copy)).toBe(false)
  expect(session.paintTerrain({ kind: 'terrain', cells: [] })).toBe(false)
  expect(session.canRedo).toBe(true)
  expect(session.redo()).toBe(true)
  expect(session.placements).toEqual(family)
  expect(session.redo()).toBe(true)
  expect(session.placements).toEqual(scaled)
  expect(session.undo()).toBe(true)
  expect(session.rotatePlacement(copy, 0.1)).toBe(true)
  expect(session.redo()).toBe(false)
})

test('최근 50개만 남기고 편집 취소 시 과거와 미래 이력을 함께 버린다', () => {
  const session = createSession(quietForest)
  const original = session.placements
  session.beginEdit()
  session.rotatePlacement('wood1', 0.01)
  const first = session.placements
  for (let i = 0; i < 50; i++) expect(session.rotatePlacement('wood1', 0.01)).toBe(true)
  const last = session.placements
  for (let i = 0; i < 50; i++) expect(session.undo()).toBe(true)
  expect(session.undo()).toBe(false)
  expect(session.placements).toEqual(first)
  for (let i = 0; i < 50; i++) expect(session.redo()).toBe(true)
  expect(session.placements).toEqual(last)
  session.undo()
  session.cancelEdit()
  expect(session.placements).toBe(original)
  session.beginEdit()
  expect(session.canUndo).toBe(false)
  expect(session.canRedo).toBe(false)
})

test('브러시를 500회 움직인 한 획의 지형과 뿌리를 함께 되돌리고 제출 후 입력을 격리한다', () => {
  const session = createSession(quietForest)
  session.beginEdit()
  const plant = 'front-left-0'
  session.movePlacement(plant, null, [0, 0, 0])
  const moved = session.placements
  const original = session.terrain.grid
  const stroke = session.beginTerrainStroke({ tool: 'raise', radiusMm: 30 })!
  for (let i = 0; i < 500; i++) stroke.paint(i / 5000 - 0.05, 0)
  expect(session.terrain.grid).toBe(original)
  expect(session.placements).toBe(moved)
  expect(session.paintTerrain(stroke.patch)).toBe(true)
  const raised = session.terrain.grid
  const rooted = session.placements
  expect(rooted).not.toEqual(moved)
  stroke.patch.cells[0].after.heightMm = -1
  stroke.paint(0.1, 0)
  expect(session.undo()).toBe(true)
  expect(session.terrain.grid).toEqual(original)
  expect(session.placements).toEqual(moved)
  expect(session.undo()).toBe(true)
  expect(session.redo()).toBe(true)
  expect(session.redo()).toBe(true)
  expect(session.terrain.grid).toEqual(raised)
  expect(session.placements).toEqual(rooted)
})

test.each([{ paused: true, speed: 5 }, { paused: false, speed: 60 }] as const)(
  '적용 시 지형과 배치만 확정하고 정지 $paused, 배속 $speed 정책과 개체 정보를 보존한다', policy => {
    const session = createSession(quietForest)
    session.setTimePolicy(policy)
    const before = session.snapshot()
    expect(session.applyEdit()).toBe(false)
    session.beginEdit()
    const copy = session.duplicatePlacement('rock1')
    session.deletePlacement('wood1')
    const stroke = session.beginTerrainStroke({ tool: 'raise', radiusMm: 30 })!
    stroke.paint(-0.15, 0.09)
    session.paintTerrain(stroke.patch)
    session.deletePlacement('rock2')
    session.undo()
    expect(session.snapshot()).toEqual(before)
    const { terrain, placements } = session
    expect(session.applyEdit()).toBe(true)
    expect(session.editing).toBe(false)
    expect(session.timePolicy).toEqual(policy)
    expect(session.placements).toBe(placements)
    expect(session.terrain).toBe(terrain)
    const after = session.snapshot()
    expect(after).toEqual({ ...before, tank: after.tank })
    expect(after.tank.fish).toEqual(before.tank.fish)
    expect(after.tank.terrain).toEqual(terrain.grid)
    expect(after.tank.hardscape.map(item => item.id)).toEqual([...before.tank.hardscape.slice(1).map(item => item.id), copy])
    expect(after.tank.plants.filter(item => item.parentId === copy)).toHaveLength(2)
    expect(after.tank.plants.every(item => item.growth === 0.5)).toBe(true)
    const save = { schemaVersion: 1, catalogVersion: 1, asOfUnixMs: 0, ...after }
    expect(validateSaveV1(save, quietForestCatalog).ok).toBe(true)
    session.beginEdit()
    expect(session.undo()).toBe(false)
    expect(session.redo()).toBe(false)
    expect(session.deletePlacement(copy!)).toBe(true)
    session.cancelEdit()
    expect(session.placements).toBe(placements)
    expect(session.snapshot()).toEqual(after)
  },
)
