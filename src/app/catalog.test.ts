import { readdir } from 'node:fs/promises'
import { expect, test } from 'vitest'
import fixture from '../../tests/fixtures/quiet-forest.v1.json'
import { createSession } from '../application/session'
import { validateSaveV1 } from '../application/validateSave'
import schema from '../contracts/save-v1.schema.json'
import { fishRadius } from '../domain/fish/avoidance'
import { createCatalog, placementModel } from '../domain/tank/catalog'
import { placementObstacles } from '../domain/tank/layout'
import { quietForest } from '../presets/quietForest'
import { neonTetra, quietForestCatalog as catalog } from '../presets/quietForestModels'

test('동일한 ID를 다시 등록하면 앞선 모델을 덮어쓰지 않고 거부한다', () => {
  const rock = placementModel(catalog, 'rock-a')
  expect(() => createCatalog([rock, { ...rock, name: '다른 돌' }])).toThrow(/중복.*rock-a/)
})

test('파일 경로와 충돌체가 잘못된 모델은 등록하지 않는다', () => {
  const rock = placementModel(catalog, 'rock-a')
  if (rock.kind !== 'rock') throw new Error('돌 모델 누락')
  // @ts-expect-error 등록 시에도 저장 계약의 ID 규칙을 확인한다.
  expect(() => createCatalog([{ ...rock, id: '../rock-a', url: '/assets/models/../rock-a.glb' }])).toThrow(/ID/)
  expect(() => createCatalog([{ ...rock, url: 'https://example.org/rock-a.glb' }])).toThrow(/rock-a/)
  expect(() => createCatalog([{ ...rock, volumeL: NaN }])).toThrow(/rock-a/)
  expect(() => createCatalog([{ ...rock, spheresMm: [] }])).toThrow(/rock-a/)
  expect(() => createCatalog([{ ...rock, spheresMm: [[0, 0, 0, -1]] }])).toThrow(/rock-a/)
  expect(() => createCatalog([{ ...neonTetra, radiusM: Infinity }])).toThrow(/neon-tetra/)
})

test('선호 높이와 군집 강도에 유한한 0~1 비율만 등록한다', () => {
  for (const value of [NaN, Infinity, -0.1, 1.01]) {
    expect(() => createCatalog([{ ...neonTetra, level: value }])).toThrow(/neon-tetra/)
    expect(() => createCatalog([{ ...neonTetra, schooling: value }])).toThrow(/neon-tetra/)
  }
  expect(() => createCatalog([{ ...neonTetra, level: 1, schooling: 0 }])).not.toThrow()
})

test('배치 모델의 기본 배율과 편집 범위는 SaveV1에 맞고 부착면은 식재 방식과 일치한다', () => {
  const { minimum, maximum } = schema.$defs.pose.properties.scale
  for (const model of catalog.values()) {
    if (model.kind === 'fish') continue
    expect(model.scale).toEqual({ min: minimum, initial: 1, max: maximum })
    expect(model.attachment).toBe(model.id === 'anubias-a' ? 'surface' : 'ground')
  }
})

test('SaveV1의 필수 ID와 세 어종의 장면 모델이 빌드 원본과 일치한다', async () => {
  expect([...catalog.keys()].sort()).toEqual([
    'anubias-a', 'carpet-a', 'corydoras', 'guppy', 'neon-tetra', 'rock-a', 'stem-a', 'wood-a',
  ])
  const urls = [...catalog.values()].flatMap(model => model.url ? [model.url] : [])
  const files = (await readdir('public/assets/models')).filter(file => file.endsWith('.glb'))
  expect(urls.sort()).toEqual(files.map(file => '/assets/models/' + file).sort())
  expect(validateSaveV1(fixture, catalog).ok).toBe(true)
  for (const speciesId of schema.$defs.fish.properties.speciesId.enum) {
    expect(catalog.get(speciesId)).toMatchObject({
      kind: 'fish', scale: 1, radiusM: fishRadius, url: `/assets/models/${speciesId}.glb`,
    })
    const input = structuredClone(fixture)
    input.tank.fish[0].speciesId = speciesId
    expect(validateSaveV1(input, catalog).ok).toBe(true)
  }
})

test('미등록 모델과 종류가 다른 ID를 저장 및 배치에서 거부한다', () => {
  const item = createSession(quietForest).placements[0]
  for (const id of ['unknown', 'constructor', 'neon-tetra']) {
    expect(() => placementModel(catalog, id)).toThrow(id)
    const input = structuredClone(fixture)
    input.tank.hardscape[0].assetId = id
    expect(validateSaveV1(input, catalog)).toMatchObject({ ok: false, rejectAt: 'domain' })
    // @ts-expect-error 잘못된 배치 ID가 런타임에 들어온 경우
    expect(() => placementObstacles(catalog, [{ ...item, assetId: id }])).toThrow(id)
  }
})

test('장면 구성 전에 누락된 모델과 잘못된 부착면, 모델이 없는 어종을 거부한다', () => {
  const layout = quietForest.layout
  const incomplete = new Map(catalog)
  incomplete.delete('wood-a')
  expect(() => createSession({ ...quietForest, catalog: incomplete })).toThrow(/wood-a/)
  const contents = layout.populate(createSession(quietForest).terrain, quietForest.seed)
  const unavailable = new Map(catalog)
  unavailable.set('guppy', { id: 'guppy', kind: 'fish', url: null })
  const start = () => createSession({ ...quietForest, catalog: unavailable, layout: { ...layout, populate: () => contents } })
  contents.fish[0].speciesId = 'guppy'
  expect(start).toThrow(/guppy/)
  contents.fish[0].speciesId = 'neon-tetra'
  contents.plants[0].parentId = null
  expect(start).toThrow(/leaf1/)
})
