import { expect, test } from 'vitest'
import fixture from '../../tests/fixtures/quiet-forest.v1.json'
import cases from '../../tests/fixtures/rejection-cases.json'
import { matchesSaveV1 } from '../contracts/save'
import { createEmptyTank } from '../domain/tank/emptyTank'
import type { Catalog } from '../domain/tank/validate'
import { validateSaveV1 } from './validateSave'

const catalog: Catalog = new Map([
  ['rock-a', { kind: 'rock' }],
  ['wood-a', { kind: 'wood' }],
  ['anubias-a', { kind: 'plant', attachment: 'surface' }],
  ['carpet-a', { kind: 'plant', attachment: 'ground' }],
  ['stem-a', { kind: 'plant', attachment: 'ground' }],
  ['neon-tetra', { kind: 'fish' }],
  ['guppy', { kind: 'fish' }],
  ['corydoras', { kind: 'fish' }],
])

function replaced(path: string, value: unknown) {
  const input = structuredClone(fixture)
  const keys = path.slice(1).split('/').map(key => key.replaceAll('~1', '/').replaceAll('~0', '~'))
  const last = keys.pop()!
  let parent: object = input
  for (const key of keys) parent = Reflect.get(parent, key)
  expect(Object.hasOwn(parent, last)).toBe(true)
  Reflect.set(parent, last, value)
  return input
}

test('고요한 숲 예제의 10마리와 저장 당시의 값을 보존한다', () => {
  const result = validateSaveV1(structuredClone(fixture), catalog)
  if (!result.ok) throw new Error(result.message)
  expect(result.value).toEqual(fixture)
  expect(result.value.tank.fish).toHaveLength(10)
})

test.each(cases)('$path 변경을 $rejectAt 단계에서 거부한다', ({ path, replace, rejectAt }) => {
  const input = replaced(path, replace)
  const before = structuredClone(input)
  expect(matchesSaveV1(input)).toBe(rejectAt === 'domain')
  expect(validateSaveV1(input, catalog)).toMatchObject({ ok: false, rejectAt })
  expect(input).toEqual(before)
})

test.each([
  ['/tank/seed', '42'], ['/tank/name', ''], ['/tank/hardscape/0/assetId', 'https://example.org/a.glb'],
  ['/clock/remainderMs', 1000], ['/ecosystem/organicMg', Infinity], ['/tank/plants/1/growth', NaN],
  ['/catalogVersion', 2],
] as const)('%s의 형식이나 범위를 고쳐서 수락하지 않는다', (path, value) => {
  expect(validateSaveV1(replaced(path, value), catalog)).toMatchObject({ ok: false, rejectAt: 'schema' })
})

test('저장소 내부 필드가 섞이거나 필수 값이 빠진 입력은 도메인 검사 전에 거부한다', () => {
  for (const input of [null, {}, { ...fixture, revision: 5 }, { ...fixture, care: undefined }]) {
    expect(validateSaveV1(input, catalog)).toMatchObject({ ok: false, rejectAt: 'schema' })
  }
})

test.each([
  ['/tank/name', ' \t　'], ['/tank/waterHeightMm', 360],
  ['/tank/terrain/substrate', fixture.tank.terrain.substrate.slice(1)],
  ['/tank/fish/0/id', 'rock1'], ['/tank/plants/2/id', 'f1'],
  ['/tank/hardscape/1/assetId', 'rock-a'], ['/tank/plants/1/assetId', 'wood-a'],
  ['/tank/plants/0/parentId', null], ['/tank/plants/0/parentId', 'p2'],
  ['/tank/plants/0/parentId', 'f1'], ['/tank/plants/1/parentId', 'wood1'],
  ['/tank/plants/1/pose/positionM', [0, 0.25, 0]], ['/tank/plants/1/pose/positionM', [0.31, 0, 0]],
] as const)('%s의 잘못된 관계 또는 위치를 거부한다 (%j)', (path, value) => {
  expect(validateSaveV1(replaced(path, value), catalog)).toMatchObject({ ok: false, rejectAt: 'domain' })
})

test('활착 수초는 돌에도 붙고, 물고기는 등록된 어종만 허용한다', () => {
  const input = replaced('/tank/plants/0/parentId', 'rock1')
  input.tank.fish[0].speciesId = 'guppy'
  input.tank.fish[1].speciesId = 'corydoras'
  expect(validateSaveV1(input, catalog).ok).toBe(true)
  const incomplete = new Map(catalog)
  incomplete.delete('guppy')
  expect(validateSaveV1(input, incomplete)).toMatchObject({ ok: false, rejectAt: 'domain' })
})

test('빈 어항은 카탈로그가 비어 있어도 유효하다', () => {
  const { tank } = createEmptyTank({ id: 'empty', name: '숲', preset: 'wide90', waterHeightMm: 449, seed: 0 })
  const input = { ...fixture, tank }
  expect(validateSaveV1(input, new Map())).toEqual({ ok: true, value: input })
})

test('최대 격자의 마지막 점까지 수위와 비교하고 배열 상한은 구조 검사에서 지킨다', () => {
  const { tank } = createEmptyTank({ id: 'wide', name: '숲', preset: 'wide90', waterHeightMm: 449, seed: 0 })
  const count = 129 * 129
  const heightMm = Array<number>(count).fill(448)
  const terrain = { cols: 129, rows: 129, heightMm, substrate: Array<string>(count).fill('gravel') }
  const input = { ...fixture, tank: { ...tank, terrain } }
  expect(validateSaveV1(input, catalog).ok).toBe(true)

  heightMm[count - 1] = 449
  expect(validateSaveV1(input, catalog)).toMatchObject({ ok: false, rejectAt: 'domain' })
  heightMm.push(0)
  expect(validateSaveV1(input, catalog)).toMatchObject({ ok: false, rejectAt: 'schema' })
})
