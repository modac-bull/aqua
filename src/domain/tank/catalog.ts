import type { Fish, Hardscape } from '../../contracts/generated/save-v1'
import type { ModelId } from './placement'

export const placementScale = { min: 0.1, initial: 1, max: 4 } as const

// GLB 원점 기준 [x, y, z, 반지름] (mm).
type LocalSphere = readonly [number, number, number, number]
type PlacementModel = Readonly<{
  id: ModelId
  name: string
  url: string
  scale: typeof placementScale
} & (
  | { kind: Hardscape['kind'], attachment: 'ground', spheresMm: readonly LocalSphere[], volumeL: number }
  | { kind: 'plant', attachment: 'ground' | 'surface' }
)>

type Species = Readonly<{ id: Fish['speciesId'], kind: 'fish' } & (
  | { name: string, url: string, scale: 1, radiusM: number }
  | { url: null }
)>

type Entry = PlacementModel | Species
export type ModelCatalog = ReadonlyMap<string, Entry>

export function createCatalog(entries: readonly Entry[]): ModelCatalog {
  const catalog = new Map<string, Entry>()
  for (const entry of entries) {
    const { id } = entry
    if (catalog.has(id)) throw new RangeError(`중복된 카탈로그 ID입니다. (${id})`)
    if (!/^[A-Za-z0-9_-]{1,64}$/.test(id)) throw new RangeError(`잘못된 카탈로그 ID입니다. (${id})`)
    if (entry.url !== null && entry.url !== `/assets/models/${id}.glb`) {
      throw new RangeError(`모델 경로와 ID가 다릅니다. (${id})`)
    }
    if (entry.kind === 'fish' && entry.url !== null && (!Number.isFinite(entry.radiusM) || entry.radiusM <= 0)) {
      throw new RangeError(`물고기의 충돌 반경을 확인하세요. (${id})`)
    }
    if (entry.kind === 'rock' || entry.kind === 'wood') {
      if (!Number.isFinite(entry.volumeL) || entry.volumeL <= 0 || !entry.spheresMm.length ||
          entry.spheresMm.some(s => !s.every(Number.isFinite) || s[3] <= 0)) {
        throw new RangeError(`자연물의 부피와 충돌체를 확인하세요. (${id})`)
      }
    }
    catalog.set(id, entry)
  }
  return catalog
}

export function placementModel(catalog: ModelCatalog, id: string) {
  const model = catalog.get(id)
  if (!model) throw new RangeError(`카탈로그에 없는 ID입니다. (${id})`)
  if (model.kind === 'fish') throw new RangeError(`배치할 수 없는 어종 ID입니다. (${id})`)
  return model
}
