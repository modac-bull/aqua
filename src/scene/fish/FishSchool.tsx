import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import type { Group } from 'three'
import type { SwimPreview } from '../../application/swimPreview'
import type { FishModel } from '../../domain/tank/catalog'
import { disposeModel, loadModel } from '../models'
import { createSchoolMesh } from './schoolMesh'

export function FishSchool({ species, swim }: { species: FishModel, swim: SwimPreview }) {
  const ref = useRef<Group>(null)
  const school = useRef<ReturnType<typeof createSchoolMesh> | null>(null)
  const invalidate = useThree(state => state.invalidate)
  useFrame(() => school.current?.update())

  useEffect(() => {
    const root = ref.current!
    const controller = new AbortController()
    let source: Group | undefined
    void loadModel(species.id, species.url, controller.signal).then(model => {
      if (!model) return
      if (controller.signal.aborted) return disposeModel(model)
      source = model
      school.current = createSchoolMesh(model, swim, species)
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
  }, [species, swim, invalidate])
  return <group ref={ref} />
}
