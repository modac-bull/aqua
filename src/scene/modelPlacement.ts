import { Group } from 'three'
import type { Placement } from '../domain/tank/placement'

// 로딩 순서와 무관하게 부모의 좌표계를 먼저 만든다. 임시 모델도 이 좌표계를 쓴다.
export function placeModels(root: Group, placements: readonly Placement[]) {
  const nodes = new Map<string, Group>()
  for (const { id, pose } of placements) {
    const node = new Group()
    node.name = id
    node.position.set(...pose.positionM)
    node.rotation.set(...pose.rotationXYZRad)
    node.scale.setScalar(pose.scale)
    nodes.set(id, node)
  }
  for (const { id, parentId } of placements) {
    const parent = parentId ? nodes.get(parentId)! : root
    parent.add(nodes.get(id)!)
  }
  return nodes
}
