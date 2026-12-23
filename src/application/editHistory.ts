import type { Fish } from '../contracts/generated/save-v1'
import { moveItem, type PlacementItem as Item } from '../domain/tank/edit'
import { checkLayout, type Collider } from '../domain/tank/layout'
import type { Placement } from '../domain/tank/placement'
import type { Terrain } from '../domain/tank/terrain'
import { applyTerrainPatch, type TerrainPatch } from '../domain/tank/terrainBrush'

type Entry = Item | Fish
type ItemPatch = {
  kind: 'item'
  list: 'hardscape' | 'plants' | 'fish'
  id: string
  index: number
  before: Entry | null
  after: Entry | null
}
type Command = { label: string, patches: readonly (ItemPatch | TerrainPatch)[] }
type Validation = { result: ReturnType<typeof checkLayout>, obstacles: readonly Collider[] }

function listOf(item: Entry) {
  if ('speciesId' in item) return 'fish'
  return 'kind' in item ? 'hardscape' : 'plants'
}

export function itemPatch(index: number, before: Entry | null, after: Entry | null): ItemPatch {
  const item = before ?? after!
  return { kind: 'item', list: listOf(item), id: item.id, index, before, after }
}

export function isRooted(item: Item) {
  return 'parentId' in item && item.parentId === null
}

export function createEditHistory(
  initial: { terrain: Terrain, items: readonly Item[], placements: readonly Placement[], fish: readonly Fish[] },
  view: (item: Item) => Placement,
  obstacles: (placements: readonly Placement[]) => readonly Collider[],
  previewFish: (fish: readonly Fish[], terrain: Terrain, obstacles: readonly Collider[]) => void,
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
    let fish: Fish[] | undefined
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
      const rows: Entry[] = list === 'fish' ? (fish ??= draft.fish.slice()) : (items ??= draft.items.slice())
      // 항목은 불변이므로 같은 참조여야 앞선 명령의 결과와 일치한다.
      if (!Number.isInteger(index) || index < 0 || index > rows.length) return false
      if (before && (rows[index] !== before || before.id !== id || listOf(before) !== list)) return false
      if (after && (after.id !== id || listOf(after) !== list)) return false
      if (!before && (!after || (items ?? draft.items).some(item => item.id === id) ||
          (fish ?? draft.fish).some(item => item.id === id))) return false
      if (after) rows.splice(index, before ? 1 : 0, after)
      else rows.splice(index, 1)
    }
    const placements = items ? items.map(view) : draft.placements
    if (fish) {
      previewFish(fish, terrain, items ? obstacles(placements) : draft.validation.obstacles)
      draft.fish = fish
    }
    if (items) {
      draft.items = items
      draft.placements = placements
    }
    if (items || terrain !== draft.terrain) checked = undefined
    draft.terrain = terrain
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
