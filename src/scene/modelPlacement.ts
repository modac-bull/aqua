import { Group, Mesh } from 'three'
import type { ModelCatalog, ModelId, Placement } from '../domain/tank/placement'
import { disposeModel, loadModel } from './models'
import { swayPlant } from './plants/sway'
import type { WaterPhase } from './water/shaders'

export function setPlacementPose(node: Group, pose: Placement['pose']) {
  node.position.set(...pose.positionM)
  node.rotation.set(...pose.rotationXYZRad)
  node.scale.setScalar(pose.scale)
}

// 로딩 순서와 무관하게 부모의 좌표계를 먼저 만든다. 임시 모델도 이 좌표계를 쓴다.
export function placeModels(
  root: Group, placements: readonly Placement[], nodes = new Map<string, Group>(),
  onCreate?: (node: Group, assetId: ModelId) => void,
) {
  const ids = new Set<string>()
  for (const { id, assetId, pose } of placements) {
    ids.add(id)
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
  }
  for (const [id, node] of nodes) {
    if (ids.has(id)) continue
    node.removeFromParent()
    nodes.delete(id)
  }
  for (const { id, parentId } of placements) {
    const parent = parentId ? nodes.get(parentId)! : root
    const node = nodes.get(id)!
    if (node.parent !== parent) parent.add(node)
  }
  return nodes
}

export function createScenery(root: Group, catalog: ModelCatalog, phase: WaterPhase | undefined, invalidate: () => void) {
  const controller = new AbortController()
  const nodes = new Map<string, Group>()
  // 로딩 중인 종류도 기록하여 복제할 때 같은 파일을 다시 요청하지 않는다.
  const templates = new Map<ModelId, Group | undefined>()

  function attach(group: Group, assetId: ModelId) {
    if (templates.has(assetId)) {
      const template = templates.get(assetId)
      if (template) group.add(template.clone())
      return
    }
    const order = templates.size + 1
    templates.set(assetId, undefined)
    void loadModel(assetId, catalog[assetId], controller.signal).then(model => {
      if (!model) return
      if (controller.signal.aborted) return disposeModel(model)
      const hardscape = assetId === 'wood-a' || assetId === 'rock-a'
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
        if (node.userData.assetId === assetId) node.add(model.clone())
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
