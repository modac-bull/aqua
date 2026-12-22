import { moveItem, type PlacementItem as Item } from '../domain/tank/edit'
import { checkLayout, type Collider } from '../domain/tank/layout'
import type { Placement } from '../domain/tank/placement'
import type { Terrain } from '../domain/tank/terrain'
import { applyTerrainPatch, type TerrainPatch } from '../domain/tank/terrainBrush'

type ItemPatch = {
  kind: 'item'
  list: 'hardscape' | 'plants'
  id: string
  index: number
  before: Item | null
  after: Item | null
}
type Command = { label: string, patches: readonly (ItemPatch | TerrainPatch)[] }
type Validation = { result: ReturnType<typeof checkLayout>, obstacles: readonly Collider[] }

function listOf(item: Item) {
  return 'kind' in item ? 'hardscape' : 'plants'
}

export function itemPatch(index: number, before: Item | null, after: Item | null): ItemPatch {
  const item = before ?? after!
  return { kind: 'item', list: listOf(item), id: item.id, index, before, after }
}

export function isRooted(item: Item) {
  return 'parentId' in item && item.parentId === null
}

export function createEditHistory(
  initial: { terrain: Terrain, items: readonly Item[], placements: readonly Placement[] },
  view: (item: Item) => Placement,
  obstacles: (placements: readonly Placement[]) => readonly Collider[],
) {
  const past: Command[] = []
  const future: Command[] = []
  let checked: Validation | undefined
  const draft = {
    ...initial, execute, paintTerrain,
    get validation(): Validation {
      if (!checked) {
        const spheres = obstacles(draft.placements)
        checked = { result: checkLayout(draft.terrain, spheres), obstacles: spheres }
      }
      return checked
    },
    get canUndo() { return past.length > 0 },
    get canRedo() { return future.length > 0 },
    undo: () => replay(past, future, true),
    redo: () => replay(future, past, false),
  }

  function apply(patches: Command['patches'], reverse: boolean, terrain: Terrain = draft.terrain) {
    let items: Item[] | undefined
    for (const patch of reverse ? patches.slice().reverse() : patches) {
      if (patch.kind === 'terrain') {
        const next = applyTerrainPatch(terrain, patch, reverse)
        if (!next) return false
        terrain = next
        continue
      }
      const { index, id, list } = patch
      const before = reverse ? patch.after : patch.before
      const after = reverse ? patch.before : patch.after
      items ??= draft.items.slice()
      // 항목은 불변이므로 같은 참조여야 앞선 명령의 결과와 일치한다.
      if (!Number.isInteger(index) || index < 0 || index > items.length) return false
      if (before && (items[index] !== before || before.id !== id || listOf(before) !== list)) return false
      if (after && (after.id !== id || listOf(after) !== list)) return false
      if (!before && (!after || items.some(item => item.id === id))) return false
      if (after) items.splice(index, before ? 1 : 0, after)
      else items.splice(index, 1)
    }
    if (items) {
      draft.items = items
      draft.placements = items.map(view)
    }
    draft.terrain = terrain
    checked = undefined
    return true
  }

  function execute(label: string, patches: ItemPatch[], stroke?: { terrain: Terrain, patch: TerrainPatch }) {
    if (!patches.length && !stroke) return false
    const command = { label, patches: stroke ? [structuredClone(stroke.patch), ...patches] : patches }
    if (!apply(patches, false, stroke?.terrain)) return false
    past.push(command)
    if (past.length > 50) past.shift()
    future.length = 0
    return true
  }

  function paintTerrain(patch: TerrainPatch) {
    const terrain = applyTerrainPatch(draft.terrain, patch)
    if (!terrain) return false
    const patches: ItemPatch[] = []
    if (terrain.grid.heightMm !== draft.terrain.grid.heightMm) {
      const layout = { terrain, items: draft.items }
      for (const [index, item] of draft.items.entries()) {
        if (!isRooted(item)) continue
        const moved = moveItem(layout, item, null, item.pose.positionM)
        if (moved) patches.push(itemPatch(index, item, moved))
      }
    }
    return execute('지형 변경', patches, { terrain, patch })
  }

  function replay(from: Command[], to: Command[], reverse: boolean) {
    const command = from.at(-1)
    if (!command || !apply(command.patches, reverse)) return false
    from.pop()
    to.push(command)
    return true
  }

  return draft
}
