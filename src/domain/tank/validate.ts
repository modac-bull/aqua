import type { Hardscape, Tank } from '../../contracts/generated/save-v1'
import { maxFishCount } from '../fish/residents'
import { isRatio } from './catalog'
import { tankBounds, tankSizes } from './dimensions'
import { createTerrain, type Terrain } from './terrain'

export type Catalog = ReadonlyMap<string,
  | { kind: Hardscape['kind'] | 'fish' }
  | { kind: 'plant', attachment: 'ground' | 'surface' }
>

export function validateTank(tank: Tank, catalog: Catalog) {
  if (!tank.name.trim()) throw new RangeError('어항 이름은 공백만으로 구성할 수 없습니다.')
  const bounds = tankBounds({ ...tankSizes[tank.preset], waterHeight: tank.waterHeightMm / 1000 })
  validateContents(tank, createTerrain(tank.terrain, bounds), catalog)
}

export function validateContents(tank: Tank, terrain: Terrain, catalog: Catalog) {
  if (tank.fish.length > maxFishCount) throw new RangeError('물고기 수량이 저장 한도를 초과합니다.')
  const ids = new Set<string>()
  for (const { id } of [...tank.hardscape, ...tank.plants, ...tank.fish]) {
    if (typeof id !== 'string' || !/^[A-Za-z0-9_-]{1,64}$/.test(id)) throw new RangeError('잘못된 개체 ID입니다.')
    if (ids.has(id)) throw new RangeError(`개체 ID ${id}가 중복됩니다.`)
    ids.add(id)
  }

  const parents = new Set<string>()
  for (const { id, kind, assetId } of tank.hardscape) {
    if (catalog.get(assetId)?.kind !== kind) throw new RangeError(`${id}에 맞는 자연물이 카탈로그에 없습니다. (${assetId})`)
    parents.add(id)
  }
  for (const { id, assetId, parentId, pose, growth } of tank.plants) {
    const plant = catalog.get(assetId)
    if (plant?.kind !== 'plant') throw new RangeError(`${id}의 수초가 카탈로그에 없습니다. (${assetId})`)
    if (!isRatio(growth)) throw new RangeError(`${id}의 성장도가 유효하지 않습니다.`)
    if (plant.attachment === 'surface') {
      if (parentId === null || !parents.has(parentId)) throw new RangeError(`${id}를 고정할 돌이나 유목이 없습니다.`)
    } else {
      if (parentId !== null) throw new RangeError(`지면형 수초 ${id}는 자연물에 붙일 수 없습니다.`)
      const [x, y, z] = pose.positionM
      // mm를 m로 바꿔 보간할 때 생기는 부동소수점 오차를 허용한다.
      if (Math.abs(terrain.heightAt(x, z) - y) > 1e-9) {
        throw new RangeError(`${id}의 식재 높이가 지형과 다릅니다.`)
      }
    }
  }
  for (const { id, speciesId, ageSec, satiety, stress } of tank.fish) {
    if (catalog.get(speciesId)?.kind !== 'fish') throw new RangeError(`${id}의 어종이 카탈로그에 없습니다. (${speciesId})`)
    if (!Number.isSafeInteger(ageSec) || ageSec < 0 || !isRatio(satiety) || !isRatio(stress)) {
      throw new RangeError(`${id}의 나이·포만감·스트레스가 유효하지 않습니다.`)
    }
  }
}
