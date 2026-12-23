import type { Clock, Fish, SaveV1, Tank } from '../contracts/generated/save-v1'
import { canAddFish, newFish } from '../domain/fish/residents'
import type { ModelCatalog } from '../domain/tank/catalog'
import { duplicateItems, moveItem, rotateItem, scaleItem, type PlacementItem as Item } from '../domain/tank/edit'
import { createEmptyTank, type EmptyTankInput } from '../domain/tank/emptyTank'
import { placementObstacles, type checkLayout } from '../domain/tank/layout'
import type { Placement, TankContents } from '../domain/tank/placement'
import { createTerrain, type Terrain } from '../domain/tank/terrain'
import { createTerrainStroke, type TerrainBrush, type TerrainPatch } from '../domain/tank/terrainBrush'
import { validateContents } from '../domain/tank/validate'
import { createEditHistory, isRooted, itemPatch } from './editHistory'
import { createSwimPreview, type SwimPreview } from './swimPreview'

type World = Pick<SaveV1, 'tank' | 'clock' | 'ecosystem' | 'care'>
type TimePolicy = Pick<Clock, 'speed' | 'paused'>
export type TerrainStroke = ReturnType<typeof createTerrainStroke> & { rootIds: ReadonlySet<string> }

// createTerrain에서 행과 열이 각각 2 이상인 격자만 허용한다.
function copyCells<T>(cells: readonly T[]): [T, T, T, T, ...T[]] {
  return [cells[0], cells[1], cells[2], cells[3], ...cells.slice(4)]
}

type EditDraft = ReturnType<typeof createEditHistory>
type Layout = {
  terrain(seed: number): Tank['terrain']
  populate(terrain: Terrain, seed: number): TankContents
}

export type AquariumSession = Readonly<{
  catalog: ModelCatalog
  terrain: Terrain
  placements: readonly Placement[]
  fish: readonly Readonly<Fish>[]
  swim: SwimPreview
  editing: boolean
  layoutCheck: ReturnType<typeof checkLayout> | null
  timePolicy: TimePolicy
  setTimePolicy(policy: TimePolicy): void
  beginEdit(): void
  applyEdit(): boolean
  cancelEdit(): void
  canUndo: boolean
  canRedo: boolean
  undo(): boolean
  redo(): boolean
  beginTerrainStroke(brush: TerrainBrush): TerrainStroke | null
  paintTerrain(patch: TerrainPatch): boolean
  movePlacement(id: string, parentId: string | null, positionM: Placement['pose']['positionM']): boolean
  rotatePlacement(id: string, radians: number): boolean
  scalePlacement(id: string, scale: number): boolean
  duplicatePlacement(id: string): string | null
  deletePlacement(id: string): boolean
  addFish(speciesId: Fish['speciesId'], count: number): boolean
  deleteFish(id: string): boolean
  snapshot(): World
}>

export function createSession(input: EmptyTankInput & { layout?: Layout, catalog?: ModelCatalog }): AquariumSession {
  const { tank, bounds } = createEmptyTank(input)
  const { layout } = input
  const catalog: ModelCatalog = input.catalog ?? new Map()
  if (layout) tank.terrain = layout.terrain(tank.seed)
  let terrain = createTerrain(tank.terrain, bounds)
  let items: readonly Item[] = []
  if (layout) {
    const { hardscape, plants, fish } = layout.populate(terrain, tank.seed)
    tank.hardscape = hardscape
    tank.plants = plants
    tank.fish = fish
    validateContents(tank, terrain, catalog)
    for (const { speciesId } of fish) {
      if (catalog.get(speciesId)?.url === null) throw new RangeError(`장면용 어종 모델이 없습니다. (${speciesId})`)
    }
    items = [...hardscape, ...plants]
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
  let placements: readonly Placement[] = items.map(view)
  const lightStartMin = 9 * 60
  const world: World = {
    tank,
    clock: { elapsedSec: lightStartMin * 60, remainderMs: 0, speed: 1, paused: false, offline: 'cap24h' },
    ecosystem: { temperatureC: 24, organicMg: 0, nutrientMg: 0, filterCapacityMgPerHour: 8 },
    care: { lightStartMin, lightDurationMin: 8 * 60, lightIntensity: 0.8, autoFeed: false, feedAtMin: 10 * 60 },
  }
  let draft: EditDraft | undefined
  const obstacles = (items: readonly Placement[]) => placementObstacles(catalog, items)
  const swim = createSwimPreview(tank.seed, terrain, obstacles(placements), tank.fish, () => !!draft)
  // 시작 ID는 삭제 후에도 예약하고 이후 발급한 번호는 편집 취소 시에도 되감지 않는다.
  const initialIds = new Set([tank.id, ...items.map(item => item.id), ...tank.fish.map(fish => fish.id)])
  const sequence = { copy: 0, f: 0 }
  function nextId(prefix: 'copy' | 'f' = 'copy') {
    let id: string
    do {
      id = `${prefix}${++sequence[prefix]}`
    } while (initialIds.has(id))
    return id
  }
  function transform(id: string, label: string, update: (item: Item, edit: EditDraft) => Item | null) {
    if (!draft) return false
    const index = draft.items.findIndex(item => item.id === id)
    const item = draft.items[index]
    if (!item) return false
    const next = update(item, draft)
    return !!next && draft.execute(label, [itemPatch(index, item, next)])
  }

  return {
    catalog,
    swim,
    get terrain() { return draft?.terrain ?? terrain },
    get placements() { return draft?.placements ?? placements },
    get fish() { return draft?.fish ?? tank.fish },
    get editing() { return !!draft },
    get layoutCheck() { return draft?.validation.result ?? null },
    get canUndo() { return draft?.canUndo ?? false },
    get canRedo() { return draft?.canRedo ?? false },
    undo: () => draft?.undo() ?? false,
    redo: () => draft?.redo() ?? false,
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
      draft ??= createEditHistory({ terrain, items, placements, fish: tank.fish }, view, obstacles, swim.previewFish)
    },
    applyEdit() {
      if (!draft || !draft.validation.result.ok) return false
      if (!swim.applyLayout(draft.terrain, draft.validation.obstacles)) return false
      if (draft.fish !== tank.fish) tank.fish = draft.fish.slice()
      if (draft.terrain !== terrain) {
        terrain = draft.terrain
        const { heightMm, substrate } = terrain.grid
        tank.terrain = { ...terrain.grid, heightMm: copyCells(heightMm), substrate: copyCells(substrate) }
      }
      if (draft.items !== items) {
        items = draft.items
        placements = draft.placements
        tank.hardscape = items.filter(item => 'kind' in item)
        tank.plants = items.filter(item => 'parentId' in item)
      }
      draft = undefined
      return true
    },
    cancelEdit() {
      swim.cancelPreview()
      draft = undefined
    },
    beginTerrainStroke(brush) {
      if (!draft) return null
      const rootIds = new Set(draft.items.filter(isRooted).map(item => item.id))
      return { ...createTerrainStroke(draft.terrain, brush), rootIds }
    },
    paintTerrain: patch => draft?.paintTerrain(patch) ?? false,
    movePlacement(id, parentId, positionM) {
      return transform(id, '이동', (item, edit) => moveItem(edit, item, parentId, positionM))
    },
    rotatePlacement(id, radians) {
      return transform(id, '회전', item => rotateItem(item, radians))
    },
    scalePlacement(id, scale) {
      return transform(id, '배율 변경', item => scaleItem(item, scale))
    },
    duplicatePlacement(id) {
      if (!draft) return null
      const copies = duplicateItems(draft, id, nextId)
      if (!copies) return null
      const start = draft.items.length
      const patches = copies.map((item, index) => itemPatch(start + index, null, item))
      return draft.execute('복제', patches) ? copies[0].id : null
    },
    deletePlacement(id) {
      if (!draft || !draft.items.some(item => item.id === id)) return false
      const patches = []
      for (let i = draft.items.length - 1; i >= 0; i--) {
        const item = draft.items[i]
        if (item.id === id || ('parentId' in item && item.parentId === id)) patches.push(itemPatch(i, item, null))
      }
      return draft.execute('삭제', patches)
    },
    addFish(speciesId, count) {
      if (!draft || !canAddFish(catalog, speciesId, count, draft.fish.length) || !draft.validation.result.ok) return false
      const start = draft.fish.length
      const patches = Array.from({ length: count }, (_, i) => itemPatch(start + i, null, newFish(nextId('f'), speciesId)))
      return draft.execute('물고기 추가', patches)
    },
    deleteFish(id) {
      if (!draft) return false
      const index = draft.fish.findIndex(fish => fish.id === id)
      return index >= 0 && draft.execute('물고기 삭제', [itemPatch(index, draft.fish[index], null)])
    },
    snapshot: () => structuredClone(world),
  }
}
