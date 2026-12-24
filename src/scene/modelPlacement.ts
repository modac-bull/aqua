import { Group, Mesh, type Object3D } from 'three'
import type { ModelCatalog } from '../domain/tank/catalog'
import type { ModelId, Placement } from '../domain/tank/placement'
import { disposeModel, loadModel } from './models'
import { swayPlant } from './plants/sway'
import type { WaterPhase } from './water/shaders'

export function setPlacementPose(node: Group, pose: Placement['pose']) {
  node.position.set(...pose.positionM)
  node.rotation.set(...pose.rotationXYZRad)
  node.scale.setScalar(pose.scale)
}

// 원본 GLB가 성장도 0.5다. 양쪽 구간에서 각각 어린 잎과 성숙한 잎으로 보간한다.
function setGrowth(node: Group, growth: number) {
  const offset = growth * 2 - 1
  node.traverse(mesh => {
    if (!(mesh instanceof Mesh) || !mesh.morphTargetInfluences) return
    mesh.morphTargetInfluences[0] = Math.max(0, -offset)
    mesh.morphTargetInfluences[1] = Math.max(0, offset)
  })
}

// 로딩 순서와 무관하게 부모의 좌표계를 먼저 만든다. 임시 모델도 이 좌표계를 쓴다.
export function placeModels(
  root: Group, placements: readonly Placement[], nodes = new Map<string, Group>(),
  onCreate?: (node: Group, assetId: ModelId) => void,
) {
  const order = new Map<string, number>()
  for (const { id, assetId, pose, growth } of placements) {
    order.set(id, order.size)
    let node = nodes.get(id)
    if (!node || node.userData.assetId !== assetId) {
      node?.removeFromParent()
      node = new Group()
      node.name = id
      node.userData = { placementId: id, assetId }
      nodes.set(id, node)
      onCreate?.(node, assetId)
    }
    setPlacementPose(node, pose)
    if (growth !== node.userData.growth) {
      node.userData.growth = growth
      setGrowth(node, growth ?? 0.5)
    }
  }
  for (const [id, node] of nodes) {
    if (order.has(id)) continue
    node.removeFromParent()
    nodes.delete(id)
  }
  for (const { id, parentId } of placements) {
    const parent = parentId ? nodes.get(parentId)! : root
    const node = nodes.get(id)!
    if (node.parent !== parent) parent.add(node)
  }
  // 복원된 그룹은 마지막에 추가되므로 배치 순서를 되살리고 비동기 모델은 부착물 뒤에 둔다.
  const index = (node: Object3D) => order.get(node.userData.placementId) ?? order.size
  const compare = (a: Object3D, b: Object3D) => index(a) - index(b)
  root.children.sort(compare)
  for (const node of nodes.values()) if (node.children.length > 1) node.children.sort(compare)
  return nodes
}

export function createScenery(root: Group, catalog: ModelCatalog, phase: WaterPhase | undefined, invalidate: () => void) {
  const controller = new AbortController()
  const nodes = new Map<string, Group>()
  // 로딩 중인 종류도 기록하여 복제할 때 같은 파일을 다시 요청하지 않는다.
  const templates = new Map<ModelId, Group | undefined>()

  function attach(group: Group, assetId: ModelId) {
    const modelInfo = catalog.get(assetId)
    const hardscape = modelInfo?.kind === 'wood' || modelInfo?.kind === 'rock'
    group.userData.attachmentSurface = hardscape
    if (templates.has(assetId)) {
      const template = templates.get(assetId)
      if (template) group.add(template.clone())
      return
    }
    const order = templates.size + 1
    templates.set(assetId, undefined)
    void loadModel(assetId, modelInfo?.url ?? undefined, controller.signal).then(model => {
      if (!model) return
      if (controller.signal.aborted) return disposeModel(model)
      model.traverse(node => {
        if (!(node instanceof Mesh)) return
        // 그룹 순서를 바꾸면 반투명 자식까지 물과 전면 유리보다 늦게 그려진다.
        if (!Array.isArray(node.material) && !node.material.transparent) node.renderOrder = order
        node.castShadow = hardscape
        node.receiveShadow = true
        if (phase && !hardscape) swayPlant(node, phase)
      })
      templates.set(assetId, model)
      for (const node of nodes.values()) {
        if (node.userData.assetId !== assetId) continue
        node.add(model.clone())
        if (node.userData.growth !== undefined) setGrowth(node, node.userData.growth)
      }
      invalidate()
    })
  }

  return {
    update(placements: readonly Placement[]) {
      placeModels(root, placements, nodes, attach)
      invalidate()
    },
    dispose() {
      controller.abort()
      root.clear()
      nodes.clear()
      for (const template of templates.values()) if (template) disposeModel(template)
      templates.clear()
    },
  }
}
