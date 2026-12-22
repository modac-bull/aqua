import { expect, test } from 'vitest'
import { createSession } from '../application/session'
import { quietForest } from '../presets/quietForest'

test('초안에서만 유목을 지형에 맞춰 옮기고 회전·확대해도 자식의 로컬 자세와 확정본을 유지한다', () => {
  const session = createSession(quietForest)
  const saved = session.snapshot()
  const original = session.placements
  const wood = original.find(item => item.id === 'wood1')!
  const children = original.filter(item => item.parentId === wood.id)
  expect(session.movePlacement(wood.id, null, [0, 0, 0])).toBe(false)
  expect(session.rotatePlacement(wood.id, 1)).toBe(false)
  expect(session.scalePlacement(wood.id, 2)).toBe(false)
  expect(session.duplicatePlacement(wood.id)).toBeNull()
  expect(session.deletePlacement(wood.id)).toBe(false)
  session.beginEdit()
  expect(session.movePlacement(wood.id, null, [0.1, 0, -0.01])).toBe(true)
  expect(session.rotatePlacement(wood.id, 2 * Math.PI + 0.7)).toBe(true)
  expect(session.scalePlacement(wood.id, 1.2)).toBe(true)
  const moved = session.placements.find(item => item.id === wood.id)!
  expect(moved.pose.positionM).toEqual([0.1, session.terrain.heightAt(0.1, -0.01), -0.01])
  expect(moved.pose.rotationXYZRad[1]).toBeCloseTo(0.76)
  expect(moved.pose.scale).toBe(1.2)
  for (const child of children) expect(session.placements.find(item => item.id === child.id)).toBe(child)
  expect(session.snapshot()).toEqual(saved)
  session.cancelEdit()
  expect(session.placements).toBe(original)
  expect(session.snapshot()).toEqual(saved)
})

test('활착 수초는 돌로 옮긴 뒤 새 부모를 따르며 단독 복제·삭제도 독립적이다', () => {
  const session = createSession(quietForest)
  session.beginEdit()
  const local: [number, number, number] = [0.01, 0.03, -0.02]
  expect(session.movePlacement('leaf1', 'rock1', local)).toBe(true)
  local[0] = 2
  expect(session.deletePlacement('wood1')).toBe(true)
  expect(session.placements.some(item => item.parentId === 'wood1')).toBe(false)
  const id = session.duplicatePlacement('leaf1')
  expect(id).not.toBeNull()
  expect(session.deletePlacement('leaf1')).toBe(true)
  expect(session.placements.find(item => item.id === id)).toMatchObject({
    parentId: 'rock1', pose: { positionM: [0.01, 0.03, -0.02] },
  })
})

test('자연물 복제는 부착 수초까지 고유 ID를 부여하고 원본 및 앞선 복제본과 독립적이다', () => {
  const session = createSession({
    ...quietForest, id: 'copy1',
    layout: { ...quietForest.layout, populate(terrain, seed) {
      const result = quietForest.layout.populate(terrain, seed)
      result.fish[0].id = 'copy2'
      result.plants[0].id = 'copy3'
      return result
    } },
  })
  const saved = session.snapshot()
  const original = session.placements
  const children = original.filter(item => item.parentId === 'wood1')
  const ids = new Set([saved.tank.id, ...saved.tank.fish.map(fish => fish.id), ...original.map(item => item.id)])
  session.beginEdit()
  for (let i = 0; i < 3; i++) {
    const id = session.duplicatePlacement('wood1')!
    const copies = session.placements.filter(item => item.id === id || item.parentId === id)
    expect(copies).toHaveLength(4)
    for (const copy of copies) {
      expect(copy.id).toMatch(/^[A-Za-z0-9_-]{1,64}$/)
      expect(ids.has(copy.id)).toBe(false)
      ids.add(copy.id)
    }
    const leaves = copies.filter(item => item.parentId === id)
    expect(leaves.map(item => item.pose)).toEqual(children.map(item => item.pose))
    expect(leaves[0].pose.positionM).not.toBe(children[0].pose.positionM)
    expect(session.scalePlacement(id, 0.5)).toBe(true)
    expect(session.deletePlacement(id)).toBe(true)
    expect(session.placements).toEqual(original)
  }
  expect(session.snapshot()).toEqual(saved)
})

test('자연물 128개 또는 수초 512개 제한을 넘는 복제는 일부만 추가하지 않는다', () => {
  const session = createSession(quietForest)
  session.beginEdit()
  for (let i = 84; i < 511; i++) expect(session.duplicatePlacement('leaf2')).not.toBeNull()
  const almostFull = session.placements
  expect(session.duplicatePlacement('rock1')).toBeNull()
  expect(session.placements).toBe(almostFull)
  expect(session.duplicatePlacement('back-left-0')).not.toBeNull()
  expect(session.duplicatePlacement('leaf2')).toBeNull()
  for (let i = 9; i < 128; i++) expect(session.duplicatePlacement('rock2')).not.toBeNull()
  const full = session.placements
  expect(full).toHaveLength(640)
  expect(session.duplicatePlacement('rock2')).toBeNull()
  expect(session.placements).toBe(full)
})

test('무효한 좌표·대상·회전·배율과 변화 없는 입력은 초안을 교체하지 않는다', () => {
  const session = createSession(quietForest)
  session.beginEdit()
  const before = session.placements
  expect(session.duplicatePlacement('missing')).toBeNull()
  expect(session.deletePlacement('missing')).toBe(false)
  expect(session.movePlacement('wood1', null, [0.31, 0, 0])).toBe(false)
  expect(session.movePlacement('leaf1', null, [0, 0, 0])).toBe(false)
  expect(session.movePlacement('leaf1', 'leaf2', [0, 0, 0])).toBe(false)
  expect(session.movePlacement('back-left-0', 'wood1', [0, 0, 0])).toBe(false)
  expect(session.movePlacement('leaf1', 'rock1', [2.1, 0, 0])).toBe(false)
  expect(session.movePlacement('leaf1', 'rock1', [0, NaN, 0])).toBe(false)
  expect(session.movePlacement('wood1', null, [0.154, 0, 0.014])).toBe(false)
  expect(session.rotatePlacement('wood1', Infinity)).toBe(false)
  expect(session.rotatePlacement('wood1', 2 * Math.PI)).toBe(false)
  for (const scale of [NaN, 0.09, 1, 4.01]) expect(session.scalePlacement('wood1', scale)).toBe(false)
  expect(session.placements).toBe(before)
  expect(session.scalePlacement('wood1', 0.1)).toBe(true)
  expect(session.scalePlacement('wood1', 4)).toBe(true)
  expect(session.movePlacement('back-left-0', null, [0.3, 0, 0.15])).toBe(true)
  const copy = session.duplicatePlacement('back-left-0')
  const [x, y, z] = session.placements.find(item => item.id === copy)!.pose.positionM
  expect(x).toBeLessThan(0.3)
  expect(y).toBe(session.terrain.heightAt(x, z))
})
