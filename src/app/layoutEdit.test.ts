import { expect, test } from 'vitest'
import { createSession } from '../application/session'
import { quietForest } from '../presets/quietForest'

test('유목 회전으로 경계를 벗어나도 초안과 확정본을 보존하고 되돌린 각도로 다시 검사한다', () => {
  const session = createSession(quietForest)
  const saved = session.snapshot()
  const original = session.placements
  const fish = structuredClone(session.swim.fish)
  expect(session.layoutCheck).toBeNull()
  session.beginEdit()
  const initial = session.layoutCheck
  expect(initial?.ok).toBe(true)
  expect(session.rotatePlacement('wood1', Math.PI / 4)).toBe(true)
  const draft = session.placements
  expect(session.layoutCheck).toEqual({ ok: false, reason: 'bounds', id: 'wood1', side: 'front' })
  expect(session.applyEdit()).toBe(false)
  expect(session.editing).toBe(true)
  expect(session.canUndo).toBe(true)
  expect(session.placements).toBe(draft)
  expect(session.placements[0].pose.rotationXYZRad[1]).toBeCloseTo(0.06 + Math.PI / 4)
  expect(session.snapshot()).toEqual(saved)
  expect(session.swim.fish).toEqual(fish)
  expect(session.rotatePlacement('wood1', -Math.PI / 4)).toBe(true)
  expect(session.layoutCheck).toEqual(initial)
  session.cancelEdit()
  expect(session.layoutCheck).toBeNull()
  expect(session.placements).toBe(original)
  expect(session.snapshot()).toEqual(saved)
})

test('돌의 배율과 복제 수에 따라 물 용량을 갱신하고 용량이 소진돼도 복제본을 삭제할 수 있다', () => {
  const session = createSession(quietForest)
  const saved = session.snapshot()
  session.beginEdit()
  const original = session.layoutCheck
  if (!original?.ok) throw new Error('기본 프리셋이 유효하지 않습니다.')
  const copy = session.duplicatePlacement('rock1')!
  expect(session.scalePlacement(copy, 0.5)).toBe(true)
  const reduced = session.layoutCheck
  if (!reduced?.ok) throw new Error('축소한 돌을 배치할 수 없습니다.')
  expect(original.waterVolumeL - reduced.waterVolumeL).toBeCloseTo(0.303252 / 8, 6)
  expect(session.scalePlacement(copy, 1.38)).toBe(true)
  for (let i = 1; i < 56; i++) expect(session.duplicatePlacement('rock1')).not.toBeNull()
  const full = session.placements
  expect(session.layoutCheck).toEqual({ ok: false, reason: 'volume' })
  expect(session.applyEdit()).toBe(false)
  expect(session.placements).toBe(full)
  expect(session.deletePlacement(copy)).toBe(true)
  expect(session.layoutCheck?.ok).toBe(true)
  expect(session.snapshot()).toEqual(saved)
})

test('바닥을 높여 유영 공간이 사라지면 빈 어항의 초안을 유지하고 낮추면 다시 통과한다', () => {
  const session = createSession({ id: 'empty', name: '빈 어항', preset: 'nano30', waterHeightMm: 50, seed: 1 })
  session.beginEdit()
  const original = session.layoutCheck
  expect(original?.ok).toBe(true)
  for (const tool of ['raise', 'lower'] as const) {
    const stroke = session.beginTerrainStroke({ tool, radiusMm: 30 })!
    for (const x of [-0.15, 0.15]) for (const z of [-0.15, 0.15]) stroke.paint(x, z)
    expect(session.paintTerrain(stroke.patch)).toBe(true)
    expect(session.layoutCheck).toEqual(tool === 'raise' ? { ok: false, reason: 'swim' } : original)
    if (tool === 'raise') expect(session.applyEdit()).toBe(false)
    expect(session.terrain.grid.heightMm).toEqual(Array(4).fill(tool === 'raise' ? 10 : 0))
    expect(session.snapshot().tank.terrain.heightMm).toEqual([0, 0, 0, 0])
  }
  expect(session.applyEdit()).toBe(true)
  expect(session.editing).toBe(false)
})
