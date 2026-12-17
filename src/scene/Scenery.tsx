import { useThree } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import { DodecahedronGeometry, Group, Mesh, MeshStandardMaterial, Texture } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import type { ModelCatalog, ModelId, Placement } from '../domain/tank/placement'
import { placeModels } from './modelPlacement'

export type SceneryProps = { placements: readonly Placement[], catalog: ModelCatalog }

function placeholder(id: ModelId) {
  const model = new Group()
  model.name = `fallback:${id}`
  const wood = id === 'wood-a'
  const rock = id === 'rock-a'
  const color = wood ? '#705442' : rock ? '#948f82' : '#527342'
  const mesh = new Mesh(new DodecahedronGeometry(1), new MeshStandardMaterial({ color }))
  if (wood) {
    mesh.scale.set(0.022, 0.137, 0.022)
    mesh.rotation.z = 0.86
    mesh.position.set(-0.067, 0.07, 0)
    const root = mesh.clone()
    root.scale.set(0.03, 0.066, 0.031)
    root.position.set(0.012, 0.015, 0)
    root.rotation.z = -0.56
    model.add(root)
  } else if (rock) {
    mesh.scale.set(0.05, 0.054, 0.04)
    mesh.position.y = 0.014
  } else {
    const height = id === 'stem-a' ? 0.15 : id === 'carpet-a' ? 0.025 : 0.044
    mesh.scale.set(0.02, height * 0.55, 0.02)
    mesh.position.y = height * 0.5
  }
  return model.add(mesh)
}

async function loadModel(id: ModelId, url: string | undefined, signal: AbortSignal) {
  try {
    if (!url) throw new Error('카탈로그에서 모델을 찾을 수 없습니다.')
    const response = await fetch(url, { signal })
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    const { scene } = await new GLTFLoader().parseAsync(await response.arrayBuffer(), '')
    if (!scene.getObjectByProperty('isMesh', true)) throw new Error('비어 있는 모델입니다.')
    scene.name = id
    return scene
  } catch (error) {
    if (signal.aborted) return
    console.warn(`[AQUA] ${id} 로딩 실패, 임시 모델로 대체합니다.`, error)
    return placeholder(id)
  }
}

// 복제본은 원본의 지오메트리와 재질을 공유한다. 마지막에 원본에서 한 번만 해제한다.
function disposeModel(model: Group) {
  const resources = new Set<{ dispose(): void }>()
  model.traverse(node => {
    if (!(node instanceof Mesh)) return
    resources.add(node.geometry)
    const materials = Array.isArray(node.material) ? node.material : [node.material]
    for (const material of materials) {
      resources.add(material)
      for (const value of Object.values(material)) {
        if (value instanceof Texture) resources.add(value)
      }
    }
  })
  for (const resource of resources) resource.dispose()
}

export function Scenery({ placements, catalog }: SceneryProps) {
  const ref = useRef<Group>(null)
  const invalidate = useThree(state => state.invalidate)
  useEffect(() => {
    const root = ref.current!
    const controller = new AbortController()
    const templates: Group[] = []
    const nodes = placeModels(root, placements)

    const assetIds = [...new Set(placements.map(item => item.assetId))]
    for (const [order, assetId] of assetIds.entries()) {
      void loadModel(assetId, catalog[assetId], controller.signal).then(model => {
        if (!model) return
        if (controller.signal.aborted) return disposeModel(model)
        model.traverse(node => {
          if (!(node instanceof Mesh)) return
          // 그룹 순서를 바꾸면 반투명 자식까지 물과 전면 유리보다 늦게 그려진다.
          if (!Array.isArray(node.material) && !node.material.transparent) node.renderOrder = order + 1
          node.castShadow = assetId === 'wood-a' || assetId === 'rock-a'
          node.receiveShadow = true
        })
        templates.push(model)
        for (const item of placements) {
          if (item.assetId === assetId) nodes.get(item.id)!.add(model.clone())
        }
        invalidate()
      })
    }
    return () => {
      controller.abort()
      root.clear()
      templates.forEach(disposeModel)
    }
  }, [catalog, placements, invalidate])

  return <group name="scenery" ref={ref} />
}
