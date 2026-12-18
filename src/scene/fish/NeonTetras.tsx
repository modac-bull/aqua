import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import type { Group } from 'three'
import type { SwimPreview } from '../../application/swimPreview'
import { disposeModel, loadModel } from '../models'
import { createTetras } from './tetraMesh'

export function NeonTetras({ url, swim }: { url: string, swim: SwimPreview }) {
  const ref = useRef<Group>(null)
  const school = useRef<ReturnType<typeof createTetras> | null>(null)
  const invalidate = useThree(state => state.invalidate)
  useFrame(() => school.current?.update())

  useEffect(() => {
    const root = ref.current!
    const controller = new AbortController()
    let source: Group | undefined
    void loadModel('neon-tetra', url, controller.signal).then(model => {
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
  }, [url, swim, invalidate])
  return <group name="fish" ref={ref} />
}
