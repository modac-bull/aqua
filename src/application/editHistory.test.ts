import { expect, test } from 'vitest'
import { newFish } from '../domain/fish/residents'
import type { PlacementItem } from '../domain/tank/edit'
import { createEmptyTank } from '../domain/tank/emptyTank'
import { createTerrain } from '../domain/tank/terrain'
import { createEditHistory, itemPatch } from './editHistory'

test('복합 명령 중 ID·목록·기존 항목·인덱스 오류가 있으면 초안과 다시 실행할 명령을 보존한다', () => {
  const { tank, bounds } = createEmptyTank({ id: 'a', name: '어항', preset: 'nano30', seed: 1, waterHeightMm: 240 })
  const wood: PlacementItem = {
    id: 'wood', kind: 'wood', assetId: 'wood-a',
    pose: { positionM: [0, 0, 0], rotationXYZRad: [0, 0, 0], scale: 1 },
  }
  const view = (item: PlacementItem) => ({ ...item, parentId: null })
  const resident = newFish('f1', 'neon-tetra')
  const draft = createEditHistory({
    terrain: createTerrain(tank.terrain, bounds), items: [wood], placements: [view(wood)], fish: [resident],
  }, view, () => [], () => {})
  const copy = { ...wood, id: 'copy' }
  const add = itemPatch(1, null, copy)
  expect(draft.execute('복제', [add])).toBe(true)
  expect(draft.undo()).toBe(true)
  const { items, placements, fish } = draft
  for (const invalid of [
    itemPatch(0, wood, copy), { ...itemPatch(0, wood, null), list: 'plants' as const },
    itemPatch(0, { ...wood, pose: { ...wood.pose, scale: 2 } }, null),
    itemPatch(1, null, copy), itemPatch(1.5, null, { ...wood, id: 'another' }),
    itemPatch(1, null, newFish(copy.id, 'neon-tetra')), itemPatch(1, null, { ...wood, id: resident.id }),
    itemPatch(0, { ...resident, ageSec: 1 }, null),
  ]) {
    expect(draft.execute('복합 변경', [add, itemPatch(1, null, newFish('f2', 'neon-tetra')), invalid])).toBe(false)
    expect(draft.items).toBe(items)
    expect(draft.placements).toBe(placements)
    expect(draft.fish).toBe(fish)
    expect(draft.canUndo).toBe(false)
  }
  expect(draft.redo()).toBe(true)
  expect(draft.items).toEqual([wood, copy])
})
