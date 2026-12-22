import { useThree } from '@react-three/fiber'
import { useLayoutEffect, useRef } from 'react'
import type { Group } from 'three'
import type { ModelCatalog } from '../domain/tank/catalog'
import type { Placement } from '../domain/tank/placement'
import { createScenery } from './modelPlacement'
import type { WaterPhase } from './water/shaders'

export type SceneryProps = { placements: readonly Placement[], catalog: ModelCatalog }

export function Scenery({ placements, catalog, phase }: SceneryProps & { phase?: WaterPhase }) {
  const ref = useRef<Group>(null)
  const scenery = useRef<ReturnType<typeof createScenery>>(null)
  const invalidate = useThree(state => state.invalidate)
  useLayoutEffect(() => {
    const instance = createScenery(ref.current!, catalog, phase, invalidate)
    scenery.current = instance
    return () => {
      scenery.current = null
      instance.dispose()
    }
  }, [catalog, phase, invalidate])

  useLayoutEffect(() => {
    scenery.current!.update(placements)
  }, [catalog, phase, invalidate, placements])

  return <group name="scenery" ref={ref} />
}
