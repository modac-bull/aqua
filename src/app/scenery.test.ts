import { readFile } from 'node:fs/promises'
import { Box3, Float32BufferAttribute, Group, Mesh, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { expect, test, vi } from 'vitest'
import { createSession } from '../application/session'
import { placementModel } from '../domain/tank/catalog'
import { placementObstacles } from '../domain/tank/layout'
import { quietForest, quietForestTank } from '../presets/quietForest'
import { populateQuietForest, quietForestCatalog } from '../presets/quietForestModels'
import { createScenery, placeModels } from '../scene/modelPlacement'
import { swayPlant } from '../scene/plants/sway'

const { terrain, placements: items } = createSession(quietForest)
const tank = terrain.bounds
const placementModels = [...quietForestCatalog.values()].filter(model => model.kind !== 'fish')

test('seed 42로 배치를 재현하고 모든 개체에 고유 ID를 부여한다', () => {
  expect(quietForest.seed).toBe(42)
  expect(createSession(quietForest).placements).toEqual(items)
  expect(populateQuietForest(terrain, 43).plants).not.toEqual(populateQuietForest(terrain, 42).plants)
  expect(new Set(items.map(item => item.id)).size).toBe(items.length)
  expect(new Set(items.map(item => item.assetId))).toEqual(new Set(placementModels.map(model => model.id)))
})

test('지면 배치는 소일 높이를 따르고 활착 수초는 돌 또는 유목을 참조한다', () => {
  const { cols, rows, substrate } = terrain.grid
  for (const { assetId, pose, parentId } of items) {
    if (assetId === 'anubias-a') {
      const parent = items.find(item => item.id === parentId)
      expect(['wood-a', 'rock-a']).toContain(parent?.assetId)
      continue
    }
    expect(parentId).toBeNull()
    const [x, y, z] = pose.positionM
    expect(y).toBe(terrain.heightAt(x, z))
    const col = Math.round((x - tank.left) / quietForestTank.width * (cols - 1))
    const row = Math.round((z - tank.back) / quietForestTank.depth * (rows - 1))
    expect(substrate[row * cols + col]).toBe('soil')
  }
})

test('부모보다 먼저 나열된 활착 수초도 부모의 이동·회전·배율을 따른다', () => {
  const nodes = placeModels(new Group(), [...items].reverse())
  const wood = nodes.get('wood1')!
  const plant = nodes.get('leaf1')!
  const local = plant.position.clone()
  const before = plant.getWorldPosition(new Vector3())
  wood.position.x -= 0.03
  wood.rotation.y += 0.6
  wood.scale.setScalar(0.8)
  const after = plant.getWorldPosition(new Vector3())
  expect(plant.position).toEqual(local)
  expect(after).not.toEqual(before)
  expect(after).toEqual(wood.localToWorld(local))
})

test('지면 위 정점이 없으면 휘어짐을 계산하지 않는다', () => {
  const mesh = new Mesh()
  mesh.geometry.setAttribute('position', new Float32BufferAttribute([0, -0.01, 0, 0, 0, 0], 3))
  swayPlant(mesh, { value: 0 })
  expect(mesh.geometry.hasAttribute('plantBend')).toBe(false)
})

const plantIds = ['stem-a', 'carpet-a', 'anubias-a'] as const

test('로딩 중 바뀐 성장도와 복제본의 잎을 서로 독립적으로 보간한다', async () => {
  const root = new Group()
  const plant = items.find(p => p.assetId === 'stem-a')!
  const source = await readFile('public/assets/models/stem-a.glb')
  const fetchModel = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(source))
  const mesh = (id: string) => root.getObjectByName(id)!.getObjectByProperty('isMesh', true) as Mesh
  const scenery = createScenery(root, quietForestCatalog, undefined, () => {})
  try {
    scenery.update([plant])
    scenery.update([{ ...plant, growth: 0 }])
    await vi.waitFor(() => expect(mesh(plant.id)).toBeDefined())
    const first = mesh(plant.id)
    expect(first.morphTargetInfluences).toEqual([1, 0])
    const copy = { ...plant, id: 'copy', growth: 0.75 }
    scenery.update([{ ...plant, growth: 0.25 }, copy])
    const second = mesh(copy.id)
    expect(first.morphTargetInfluences).toEqual([0.5, 0])
    expect(second.morphTargetInfluences).toEqual([0, 0.5])
    expect(second.geometry).toBe(first.geometry)
    expect(second.material).toBe(first.material)
    scenery.update([plant, { ...copy, growth: 1 }])
    expect(mesh(plant.id)).toBe(first)
    expect(first.morphTargetInfluences).toEqual([0, 0])
    expect(second.morphTargetInfluences).toEqual([0, 1])
    expect(fetchModel).toHaveBeenCalledTimes(1)
  } finally {
    scenery.dispose()
    fetchModel.mockRestore()
  }
})

async function readPlant(id: typeof plantIds[number]) {
  const data = await readFile('public' + placementModel(quietForestCatalog, id).url)
  const { scene } = await new GLTFLoader().parseAsync(Uint8Array.from(data).buffer, '')
  return scene.getObjectByProperty('isMesh', true) as Mesh
}

test.each(plantIds)('%s의 세 성장 형태에서 뿌리는 같고 지상부의 높이와 펼쳐진 면 수가 늘어난다', async id => {
  const mesh = await readPlant(id)
  expect(mesh.morphTargetDictionary).toEqual({ young: 0, mature: 1 })
  const { geometry } = mesh
  const position = geometry.getAttribute('position')
  const index = geometry.index!
  let lastHeight = 0
  let lastFaces = 0
  for (const weights of [[1, 0], [0, 0], [0, 1]]) {
    mesh.morphTargetInfluences = weights
    const points = Array.from({ length: position.count }, (_, i) => {
      const point = mesh.getVertexPosition(i, new Vector3())
      if (position.getY(i) <= 0) expect(point).toEqual(new Vector3().fromBufferAttribute(position, i))
      return point
    })
    const height = Math.max(...points.map(p => p.y))
    let faces = 0
    for (let i = 0; i < index.count; i += 3) {
      const [a, b, c] = [0, 1, 2].map(j => points[index.getX(i + j)])
      if (Math.max(a.y, b.y, c.y) <= 0) continue
      if (b.clone().sub(a).cross(c.clone().sub(a)).length() > 1e-12) faces++
    }
    expect(height).toBeGreaterThan(lastHeight)
    expect(faces).toBeGreaterThan(lastFaces)
    lastHeight = height
    lastFaces = faces
  }
})

test.each(plantIds)('%s의 각 성장 단계에서 뿌리는 고정되고 끝으로 갈수록 더 많이 휜다', async id => {
  const mesh = await readPlant(id)
  swayPlant(mesh, { value: 0 })
  const position = mesh.geometry.getAttribute('position')
  for (const [i, name] of ['youngBend', 'plantBend', 'matureBend'].entries()) {
    mesh.morphTargetInfluences = [[1, 0], [0, 0], [0, 1]][i]
    const bend = mesh.geometry.getAttribute(name)
    const heights = Array.from({ length: position.count }, (_, j) => mesh.getVertexPosition(j, new Vector3()).y)
    const top = Math.max(...heights)
    expect(heights.some(y => y <= 0)).toBe(true)
    expect(top).toBeGreaterThan(0)
    heights.forEach((y, j) => {
      const weight = Math.max(0, y) / top
      expect(bend.getX(j) / top).toBeCloseTo(weight ** 2, 6)
      expect(bend.getY(j)).toBeCloseTo(2 * weight, 6)
    })
  }
  const copy = mesh.clone()
  expect(copy.geometry).toBe(mesh.geometry)
  expect(copy.material).toBe(mesh.material)
})

test('실제 GLB가 수조와 충돌 구체 안에 있고 배율을 반영한 부피가 메타데이터와 맞는다', async () => {
  const models = new Map<string, Group>()
  for (const { id, url } of placementModels) {
    const data = await readFile('public' + url)
    const { scene } = await new GLTFLoader().parseAsync(Uint8Array.from(data).buffer, '')
    expect(scene.getObjectByProperty('isMesh', true), id).toBeDefined()
    models.set(id, scene)
  }
  const bounds = new Box3(new Vector3(tank.left, 0, tank.back), new Vector3(tank.right, tank.surface, tank.front))
  const root = new Group()
  const nodes = placeModels(root, items, new Map(), (node, id) => node.add(models.get(id)!.clone()))
  // 수초가 자라도 부모·식재점의 월드 변환은 고정되고 잎 끝이 수면이나 유리 밖으로 나가지 않는다.
  root.updateMatrixWorld()
  const matrices = items.map(({ id }) => nodes.get(id)!.matrixWorld.clone())
  for (const growth of [0, 1, 0.5]) {
    const stage = items.map(p => p.growth === undefined ? p : { ...p, growth })
    placeModels(root, stage, nodes)
    root.updateMatrixWorld()
    items.forEach(({ id, growth: value }, i) => {
      const node = nodes.get(id)!
      expect(node.matrixWorld, id).toEqual(matrices[i])
      if (value !== undefined) expect(bounds.containsBox(new Box3().setFromObject(node, true)), id).toBe(true)
    })
  }
  for (const item of items) {
    const { id, assetId } = item
    const node = nodes.get(id)!
    const spheres = placementObstacles(quietForestCatalog, [item])
    if (assetId !== 'rock-a' && assetId !== 'wood-a') {
      expect(spheres).toHaveLength(0)
      continue
    }
    const model = node.children.find(child => !child.userData.placementId)!
    expect(bounds.containsBox(new Box3().setFromObject(model, true)), id).toBe(true)
    let volume = 0
    const cross = new Vector3()
    model.traverse(mesh => {
      if (!(mesh instanceof Mesh)) return
      const position = mesh.geometry.getAttribute('position')
      const index = mesh.geometry.index
      const vertices = Array.from({ length: position.count }, (_, i) =>
        new Vector3().fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld))
      const vertex = (i: number) => vertices[index ? index.getX(i) : i]
      for (let i = 0; i < (index?.count ?? position.count); i += 3) {
        const face = [vertex(i), vertex(i + 1), vertex(i + 2)]
        volume += face[0].dot(cross.crossVectors(face[1], face[2])) / 6
        const covered = spheres.some(s => face.every(v =>
          Math.hypot(v.x - s.x, v.y - s.y, v.z - s.z) <= s.radius))
        if (!covered) throw new Error(`${id}의 ${i / 3}번째 삼각형이 충돌체를 벗어납니다.`)
      }
    })
    expect(spheres.every(s => s.id === id)).toBe(true)
    expect(spheres.reduce((sum, s) => sum + s.volumeL, 0)).toBeCloseTo(Math.abs(volume) * 1000, 5)
  }
})
