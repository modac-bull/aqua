import { Group, Mesh, Vector3 } from 'three'
import { afterEach, expect, test, vi } from 'vitest'
import type { Placement } from '../domain/tank/placement'
import { createScenery, placeModels } from './modelPlacement'
import * as models from './models'

const wood: Placement = {
  id: 'wood', assetId: 'wood-a', parentId: null,
  pose: { positionM: [0, 0.05, 0], rotationXYZRad: [0, 0, 0], scale: 1 },
}
const copy = { ...wood, id: 'copy' }

afterEach(() => vi.restoreAllMocks())

test('동반 삭제를 되돌리면 비동기 모델과 수초, 자연물의 장면 순서가 돌아온다', () => {
  const leaf: Placement = { ...wood, id: 'leaf', assetId: 'anubias-a', parentId: wood.id }
  const root = new Group()
  const nodes = placeModels(root, [wood, leaf, copy])
  const model = new Group()
  model.name = 'model'
  nodes.get('wood')!.add(model)
  const before = nodes.get('wood')!.children.map(node => node.name)
  placeModels(root, [copy], nodes)
  placeModels(root, [wood, leaf, copy], nodes, node => node.add(model.clone()))
  expect(root.children.map(node => node.name)).toEqual(['wood', 'copy'])
  expect(nodes.get('wood')!.children.map(node => node.name)).toEqual(before)
})

test('부모를 교체하고 옮겨도 기존 수초 그룹과 부모 기준 자세를 유지한다', () => {
  const root = new Group()
  const leaf: Placement = {
    id: 'leaf', assetId: 'anubias-a', parentId: wood.id,
    pose: { ...wood.pose, positionM: [0.01, 0, 0] },
  }
  const nodes = placeModels(root, [leaf, wood])
  const plant = nodes.get('leaf')!
  expect(plant.userData.placementId).toBe(leaf.id)
  placeModels(root, [{ ...leaf, parentId: copy.id }, copy], nodes)
  const parent = nodes.get('copy')!
  expect(root.children).toEqual([parent])
  expect(nodes.has(wood.id)).toBe(false)
  expect(plant.parent).toBe(parent)

  const pose = { positionM: [0.1, 0.03, 0], rotationXYZRad: [0, Math.PI / 2, 0], scale: 2 } as const
  placeModels(root, [{ ...copy, pose }, { ...leaf, parentId: copy.id }], nodes)
  expect(nodes.get('copy')).toBe(parent)
  expect(nodes.get('leaf')).toBe(plant)
  expect(plant.position.toArray()).toEqual(leaf.pose.positionM)
  expect(plant.getWorldPosition(new Vector3()).toArray()).toEqual([0.1, 0.03, -0.02])
})

test('로딩 중 삭제·복제해도 최신 배치만 연결하고 취소 시 원본 모델을 재사용한다', async () => {
  const mesh = new Mesh()
  const dispose = vi.spyOn(mesh.geometry, 'dispose')
  const load = vi.spyOn(models, 'loadModel').mockResolvedValue(new Group().add(mesh))
  const root = new Group()
  const scenery = createScenery(root, new Map([['wood-a', {
    id: 'wood-a', kind: 'wood', name: '유목', url: '/assets/models/wood-a.glb',
    scale: { min: 0.1, initial: 1, max: 4 }, attachment: 'ground', volumeL: 1, spheresMm: [[0, 0, 0, 50]],
  }]]), undefined, vi.fn())
  scenery.update([wood])
  const removed = root.children[0]
  scenery.update([copy])
  await Promise.resolve()
  expect(removed.children).toHaveLength(0)
  const reused = root.children[0]
  const instance = reused.children[0]
  scenery.update([copy, wood])
  expect(load.mock.calls[0][1]).toBe('/assets/models/wood-a.glb')
  expect(root.children.map(group => group.userData.attachmentSurface)).toEqual([true, true])
  expect(mesh.castShadow).toBe(true)
  expect(reused.children).toEqual([instance])
  expect(root.children[1].children[0]).not.toBe(instance)
  expect((root.children[1].children[0].children[0] as Mesh).geometry).toBe(mesh.geometry)
  scenery.update([])
  expect(root.children).toHaveLength(0)
  expect(dispose).not.toHaveBeenCalled()
  scenery.update([wood])
  expect(load).toHaveBeenCalledTimes(1)
  expect(root.children[0].children).toHaveLength(1)
  scenery.dispose()
  expect(root.children).toHaveLength(0)
  expect(dispose).toHaveBeenCalledTimes(1)
})

test('재마운트 뒤 도착한 이전 모델은 한 번 해제하고 현재 장면에 붙이지 않는다', async () => {
  const mesh = new Mesh()
  const dispose = vi.spyOn(mesh.geometry, 'dispose')
  const load = vi.spyOn(models, 'loadModel')
    .mockResolvedValueOnce(new Group().add(mesh))
    .mockResolvedValueOnce(new Group())
  const root = new Group()
  const old = createScenery(root, new Map(), undefined, vi.fn())
  old.update([wood])
  old.dispose()
  const current = createScenery(root, new Map(), undefined, vi.fn())
  current.update([wood])
  await Promise.resolve()
  expect(load.mock.calls[0][2].aborted).toBe(true)
  expect(root.children).toHaveLength(1)
  expect(root.children[0].children).toHaveLength(1)
  current.dispose()
  expect(dispose).toHaveBeenCalledTimes(1)
})
