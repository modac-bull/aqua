import type { Clock, Fish, SaveV1, Tank } from '../contracts/generated/save-v1'
import { duplicateItems, moveItem, rotateItem, scaleItem, type PlacementItem as Item } from '../domain/tank/edit'
import { createEmptyTank, type EmptyTankInput } from '../domain/tank/emptyTank'
import { checkLayout, type Collider } from '../domain/tank/layout'
import type { Placement, TankContents } from '../domain/tank/placement'
import { createTerrain, type Terrain } from '../domain/tank/terrain'
import { applyTerrainPatch, createTerrainStroke, type TerrainBrush, type TerrainPatch } from '../domain/tank/terrainBrush'
import { createSwimPreview, type SwimPreview } from './swimPreview'

type World = Pick<SaveV1, 'tank' | 'clock' | 'ecosystem' | 'care'>
type TimePolicy = Pick<Clock, 'speed' | 'paused'>
export type TerrainStroke = ReturnType<typeof createTerrainStroke> & { rootIds: ReadonlySet<string> }

function isRooted(item: Item) {
  return 'parentId' in item && item.parentId === null
}

type EditDraft = {
  terrain: Terrain
  items: readonly Item[]
  placements: readonly Placement[]
  fish: readonly Readonly<Fish>[]
  check?: ReturnType<typeof checkLayout>
}
type Layout = {
  terrain(seed: number): Tank['terrain']
  populate(terrain: Terrain, seed: number): TankContents
  obstacles(items: readonly Placement[]): readonly Collider[]
}

export type AquariumSession = Readonly<{
  terrain: Terrain
  placements: readonly Placement[]
  swim: SwimPreview
  editing: boolean
  layoutCheck: ReturnType<typeof checkLayout> | null
  timePolicy: TimePolicy
  setTimePolicy(policy: TimePolicy): void
  beginEdit(): void
  cancelEdit(): void
  beginTerrainStroke(brush: TerrainBrush): TerrainStroke | null
  paintTerrain(patch: TerrainPatch): boolean
  movePlacement(id: string, parentId: string | null, positionM: Placement['pose']['positionM']): boolean
  rotatePlacement(id: string, radians: number): boolean
  scalePlacement(id: string, scale: number): boolean
  duplicatePlacement(id: string): string | null
  deletePlacement(id: string): boolean
  snapshot(): World
}>

export function createSession(input: EmptyTankInput & { layout?: Layout }): AquariumSession {
  const { tank, bounds } = createEmptyTank(input)
  const { layout } = input
  if (layout) tank.terrain = layout.terrain(tank.seed)
  const terrain = createTerrain(tank.terrain, bounds)
  const items: Item[] = []
  if (layout) {
    const { hardscape, plants, fish } = layout.populate(terrain, tank.seed)
    tank.hardscape = hardscape
    tank.plants = plants
    tank.fish = fish
    items.push(...hardscape, ...plants)
  }

  // 초안에 종류·성장도까지 보존하고, 변경한 항목만 새 장면 배치로 투영한다.
  const views = new WeakMap<Item, Placement>()
  function view(item: Item): Placement {
    const existing = views.get(item)
    if (existing) return existing
    const { id, assetId, pose } = item
    const placement = { id, assetId, pose, parentId: 'parentId' in item ? item.parentId : null }
    views.set(item, placement)
    return placement
  }
  const placements = items.map(view)
  const lightStartMin = 9 * 60
  const world: World = {
    tank,
    clock: { elapsedSec: lightStartMin * 60, remainderMs: 0, speed: 1, paused: false, offline: 'cap24h' },
    ecosystem: { temperatureC: 24, organicMg: 0, nutrientMg: 0, filterCapacityMgPerHour: 8 },
    care: { lightStartMin, lightDurationMin: 8 * 60, lightIntensity: 0.8, autoFeed: false, feedAtMin: 10 * 60 },
  }
  let draft: EditDraft | undefined
  const swim = createSwimPreview(tank.seed, terrain, layout?.obstacles(placements) ?? [], tank.fish, () => !!draft)
  let sequence = 0
  function nextId() {
    let id: string
    do {
      id = `copy${++sequence}`
    } while (id === tank.id || items.some(item => item.id === id) || tank.fish.some(fish => fish.id === id))
    return id
  }
  function change(edit: EditDraft, items: Item[]) {
    edit.items = items
    edit.placements = items.map(view)
    edit.check = undefined
  }
  function transform(id: string, update: (item: Item, edit: EditDraft) => Item | null) {
    if (!draft) return false
    const item = draft.items.find(item => item.id === id)
    if (!item) return false
    const next = update(item, draft)
    if (!next) return false
    change(draft, draft.items.map(current => current === item ? next : current))
    return true
  }

  return {
    swim,
    get terrain() { return draft?.terrain ?? terrain },
    get placements() { return draft?.placements ?? placements },
    get editing() { return !!draft },
    get layoutCheck() {
      if (!draft) return null
      return draft.check ??= checkLayout(draft.terrain, layout?.obstacles(draft.placements) ?? [])
    },
    get timePolicy() {
      return { speed: world.clock.speed, paused: !!draft || world.clock.paused }
    },
    setTimePolicy({ speed, paused }) {
      if (draft) return
      if (![1, 5, 10, 60].includes(speed) || typeof paused !== 'boolean') {
        throw new RangeError('지원하지 않는 배속 또는 정지 상태입니다.')
      }
      world.clock.speed = speed
      world.clock.paused = paused
    },
    beginEdit() {
      // 바뀌지 않은 배치와 지형은 공유하고 임시 정지는 확정 시계에 쓰지 않는다.
      draft ??= { terrain, items, placements, fish: tank.fish }
    },
    cancelEdit() { draft = undefined },
    beginTerrainStroke(brush) {
      if (!draft) return null
      const rootIds = new Set(draft.items.filter(isRooted).map(item => item.id))
      return { ...createTerrainStroke(draft.terrain, brush), rootIds }
    },
    paintTerrain(patch) {
      if (!draft) return false
      const next = applyTerrainPatch(draft.terrain, patch)
      if (!next) return false
      const layout = { terrain: next, items: draft.items }
      let changed: Item[] | undefined
      if (next.grid.heightMm !== draft.terrain.grid.heightMm) {
        draft.check = undefined
        for (const [index, item] of draft.items.entries()) {
          if (!isRooted(item)) continue
          const moved = moveItem(layout, item, null, item.pose.positionM)
          if (!moved) continue
          changed ??= draft.items.slice()
          changed[index] = moved
        }
      }
      draft.terrain = next
      if (changed) change(draft, changed)
      return true
    },
    movePlacement(id, parentId, positionM) {
      return transform(id, (item, edit) => moveItem(edit, item, parentId, positionM))
    },
    rotatePlacement(id, radians) {
      return transform(id, item => rotateItem(item, radians))
    },
    scalePlacement(id, scale) {
      return transform(id, item => scaleItem(item, scale))
    },
    duplicatePlacement(id) {
      if (!draft) return null
      const copies = duplicateItems(draft, id, nextId)
      if (!copies) return null
      change(draft, [...draft.items, ...copies])
      return copies[0].id
    },
    deletePlacement(id) {
      if (!draft || !draft.items.some(item => item.id === id)) return false
      change(draft, draft.items.filter(item => item.id !== id && !('parentId' in item && item.parentId === id)))
      return true
    },
    snapshot: () => structuredClone(world),
  }
}
