import type { SaveV1, Tank } from '../contracts/generated/save-v1'
import type { Sphere } from '../domain/fish/avoidance'
import { createEmptyTank, type EmptyTankInput } from '../domain/tank/emptyTank'
import type { Placement, TankContents } from '../domain/tank/placement'
import { createTerrain, type Terrain } from '../domain/tank/terrain'
import { createSwimPreview, type SwimPreview } from './swimPreview'

type World = Pick<SaveV1, 'tank' | 'clock' | 'ecosystem' | 'care'>
type Layout = {
  terrain(seed: number): Tank['terrain']
  populate(terrain: Terrain, seed: number): TankContents
  obstacles(items: readonly Placement[]): readonly Sphere[]
}

export type AquariumSession = Readonly<{
  terrain: Terrain
  placements: readonly Placement[]
  swim: SwimPreview
  snapshot(): World
}>

export function createSession(input: EmptyTankInput & { layout?: Layout }): AquariumSession {
  const { tank, bounds } = createEmptyTank(input)
  const { layout } = input
  if (layout) tank.terrain = layout.terrain(tank.seed)
  const terrain = createTerrain(tank.terrain, bounds)
  const placements: Placement[] = []
  if (layout) {
    const { hardscape, plants, fish } = layout.populate(terrain, tank.seed)
    tank.hardscape = hardscape
    tank.plants = plants
    tank.fish = fish
    for (const { id, assetId, pose } of hardscape) placements.push({ id, assetId, pose, parentId: null })
    for (const { id, assetId, pose, parentId } of plants) placements.push({ id, assetId, pose, parentId })
  }

  const lightStartMin = 9 * 60
  const world: World = {
    tank,
    clock: { elapsedSec: lightStartMin * 60, remainderMs: 0, speed: 1, paused: false, offline: 'cap24h' },
    ecosystem: { temperatureC: 24, organicMg: 0, nutrientMg: 0, filterCapacityMgPerHour: 8 },
    care: { lightStartMin, lightDurationMin: 8 * 60, lightIntensity: 0.8, autoFeed: false, feedAtMin: 10 * 60 },
  }
  const swim = createSwimPreview(tank.seed, terrain, layout?.obstacles(placements) ?? [], tank.fish)
  return {
    terrain, placements, swim,
    snapshot: () => structuredClone(world),
  }
}
