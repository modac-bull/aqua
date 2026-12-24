import { ConeGeometry, DodecahedronGeometry, Group, Mesh, MeshStandardMaterial, SphereGeometry, Texture } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import type { FishModel } from '../domain/tank/catalog'
import type { ModelId } from '../domain/tank/placement'

type AssetId = ModelId | FishModel['id']

function placeholder(id: AssetId) {
  const model = new Group()
  model.name = `fallback:${id}`
  if (id === 'neon-tetra' || id === 'guppy' || id === 'corydoras') {
    const body = new Mesh(
      new SphereGeometry(1, 20, 12).scale(0.014, 0.005, 0.003),
      new MeshStandardMaterial({ color: id === 'guppy' ? '#f9b443' : id === 'corydoras' ? '#ded1aa' : '#4cbfe2' }),
    )
    const tail = new Mesh(
      new ConeGeometry(0.005, 0.01, 8, 5).rotateZ(-Math.PI / 2).scale(1, 1, 0.2).translate(-0.015, 0, 0),
      new MeshStandardMaterial({ color: id === 'corydoras' ? '#403b34' : '#da5947' }),
    )
    body.name = 'body'
    tail.name = 'fins'
    return model.add(body, tail)
  }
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

export async function loadModel(id: AssetId, url: string | undefined, signal: AbortSignal) {
  // StrictMode가 같은 작업에서 바로 해제하는 장면은 파일을 요청하지 않는다.
  await Promise.resolve()
  if (signal.aborted) return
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
export function disposeModel(model: Group) {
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
