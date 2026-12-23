import type { Fish } from '../../contracts/generated/save-v1'
import type { ModelCatalog } from '../tank/catalog'

// SaveV1의 배열 상한이다. 출시 수량은 실기기에서 별도로 결정한다.
export const maxFishCount = 128

export function newFish(id: string, speciesId: Fish['speciesId']): Fish {
  return { id, speciesId, ageSec: 0, satiety: 1, stress: 0 }
}

export function canAddFish(catalog: ModelCatalog, speciesId: Fish['speciesId'], count: number, current: number) {
  const model = catalog.get(speciesId)
  return model?.kind === 'fish' && model.url !== null &&
    Number.isInteger(count) && count > 0 && count <= maxFishCount - current
}
