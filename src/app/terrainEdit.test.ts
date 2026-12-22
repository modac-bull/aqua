import { expect, test } from 'vitest'
import { createSession } from '../application/session'
import type { TerrainChange } from '../domain/tank/terrainBrush'
import { quietForest } from '../presets/quietForest'

test('지형 한 획은 놓기 전까지 미리보기이며 지면 수초의 뿌리만 새 높이에 맞춘다', () => {
  const session = createSession(quietForest)
  const saved = session.snapshot()
  const original = session.terrain
  const items = session.placements
  const plant = items.find(item => item.id === 'front-left-0')!
  const [x, y, z] = plant.pose.positionM
  const brush = { tool: 'raise', radiusMm: 30 } as const
  expect(session.beginTerrainStroke(brush)).toBeNull()
  session.beginEdit()
  const stroke = session.beginTerrainStroke(brush)!
  stroke.paint(x, z)
  const preview = stroke.heightAt(x, z)
  expect(preview).toBeGreaterThan(y)
  expect(session.terrain).toBe(original)
  expect(session.placements).toBe(items)
  expect(session.paintTerrain(stroke.patch)).toBe(true)
  expect(session.terrain.grid.substrate).toBe(original.grid.substrate)
  expect(session.terrain.heightAt(x, z)).toBe(preview)
  const updated = session.placements
  expect(updated.find(item => item.id === plant.id)!.pose.positionM).toEqual([x, preview, z])
  for (const [i, item] of updated.entries()) {
    const [a, b, c] = item.pose.positionM
    if (item.assetId === 'carpet-a' || item.assetId === 'stem-a') expect(b).toBe(session.terrain.heightAt(a, c))
    if (b === items[i].pose.positionM[1]) expect(item).toBe(items[i])
  }
  expect(session.paintTerrain(stroke.patch)).toBe(false)
  expect(session.placements).toBe(updated)
  expect(session.snapshot()).toEqual(saved)
  session.cancelEdit()
  expect(session.paintTerrain(stroke.patch)).toBe(false)
  expect(session.placements).toBe(items)
  expect(session.terrain).toBe(original)
  expect(session.snapshot()).toEqual(saved)
})

test('모래·소일·자갈은 높이와 배치를 공유하고 같은 재질을 다시 칠해도 변경이 없다', () => {
  const session = createSession(quietForest)
  session.beginEdit()
  const { terrain, placements } = session
  const index = Math.floor(terrain.grid.substrate.length / 2)
  for (const tool of ['gravel', 'soil', 'sand'] as const) {
    const stroke = session.beginTerrainStroke({ tool, radiusMm: 30 })!
    stroke.paint(0, 0)
    expect(stroke.patch.cells.length).toBeGreaterThan(0)
    expect(stroke.patch.cells.length).toBeLessThan(terrain.grid.substrate.length)
    expect(session.paintTerrain(stroke.patch)).toBe(true)
    const next = session.terrain
    expect(next.grid.substrate[index]).toBe(tool)
    expect(next.grid.heightMm).toBe(terrain.grid.heightMm)
    expect(session.placements).toBe(placements)
    const repeat = session.beginTerrainStroke({ tool, radiusMm: 30 })!
    repeat.paint(0, 0)
    expect(session.paintTerrain(repeat.patch)).toBe(false)
    expect(session.terrain).toBe(next)
  }
})

test('오래된 값, 중복 칸, 잘못된 재질·높이가 섞인 획을 통째로 거부한다', () => {
  const session = createSession(quietForest)
  session.beginEdit()
  const { terrain, placements } = session
  const stroke = session.beginTerrainStroke({ tool: 'raise', radiusMm: 30 })!
  stroke.paint(0, 0)
  const [a, b] = stroke.patch.cells
  const invalid = [
    a, { ...b, index: -1 }, { ...b, index: 1.5 }, { ...b, index: terrain.grid.heightMm.length },
    { ...b, before: b.after }, { ...b, after: b.before },
    { ...b, after: { ...b.after, substrate: 'mud' } },
    ...[-1, 1.5, NaN, Infinity, 330].map(heightMm => ({ ...b, after: { ...b.after, heightMm } })),
  ]
  for (const change of invalid) {
    expect(session.paintTerrain({ kind: 'terrain', cells: [a, change as TerrainChange] })).toBe(false)
    expect(session.terrain).toBe(terrain)
    expect(session.placements).toBe(placements)
  }
})

test('지형을 먼저 고친 후 옮기거나 복제한 수초는 최신 지형을 사용하고 활착 수초와 부모는 원래 자세를 유지한다', () => {
  const session = createSession(quietForest)
  session.beginEdit()
  const { placements, terrain } = session
  const stroke = session.beginTerrainStroke({ tool: 'lower', radiusMm: 50 })!
  stroke.paint(0, 0)
  stroke.paint(0.154, 0.014)
  expect(session.paintTerrain(stroke.patch)).toBe(true)
  expect(session.movePlacement('front-right-0', null, [0, 0, 0])).toBe(true)
  const copy = session.duplicatePlacement('front-right-0')
  for (const id of ['front-right-0', copy]) {
    const [x, y, z] = session.placements.find(item => item.id === id)!.pose.positionM
    expect(y).toBe(session.terrain.heightAt(x, z))
    expect(y).toBeLessThan(terrain.heightAt(x, z))
  }
  for (const id of ['wood1', 'leaf1']) {
    expect(session.placements.find(item => item.id === id)).toBe(placements.find(item => item.id === id))
  }
})
