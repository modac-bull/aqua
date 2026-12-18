import { useThree } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import { Group, Mesh } from 'three'
import type { ModelCatalog, Placement } from '../domain/tank/placement'
import { disposeModel, loadModel } from './models'
import { placeModels } from './modelPlacement'
import { swayPlant } from './plants/sway'
import type { WaterPhase } from './water/shaders'

export type SceneryProps = { placements: readonly Placement[], catalog: ModelCatalog }

export function Scenery({ placements, catalog, phase }: SceneryProps & { phase?: WaterPhase }) {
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
        const hardscape = assetId === 'wood-a' || assetId === 'rock-a'
        model.traverse(node => {
          if (!(node instanceof Mesh)) return
          // 그룹 순서를 바꾸면 반투명 자식까지 물과 전면 유리보다 늦게 그려진다.
          if (!Array.isArray(node.material) && !node.material.transparent) node.renderOrder = order + 1
          node.castShadow = hardscape
          node.receiveShadow = true
          if (phase && !hardscape) swayPlant(node, phase)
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
  }, [catalog, placements, phase, invalidate])

  return <group name="scenery" ref={ref} />
}
