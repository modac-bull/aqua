import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import type { Group } from 'three'
import type { SwimPreview } from '../../application/swimPreview'
import type { ModelCatalog } from '../../domain/tank/catalog'
import { disposeModel, loadModel } from '../models'
import { createTetras } from './tetraMesh'

export function NeonTetras({ catalog, swim }: { catalog: ModelCatalog, swim: SwimPreview }) {
  const ref = useRef<Group>(null)
  const school = useRef<ReturnType<typeof createTetras> | null>(null)
  const invalidate = useThree(state => state.invalidate)
  useFrame(() => school.current?.update())

  useEffect(() => {
    const root = ref.current!
    const controller = new AbortController()
    let source: Group | undefined
    const id = 'neon-tetra'
    void loadModel(id, catalog.get(id)?.url ?? undefined, controller.signal).then(model => {
      if (!model) return
      if (controller.signal.aborted) return disposeModel(model)
      source = model
      school.current = createTetras(model, swim)
      root.add(school.current.group)
      invalidate()
    })
    return () => {
      controller.abort()
      root.clear()
      school.current?.dispose()
      school.current = null
      if (source) disposeModel(source)
    }
  }, [catalog, swim, invalidate])
  return <group name="fish" ref={ref} />
}
