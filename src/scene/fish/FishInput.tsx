import { useFrame, useThree } from '@react-three/fiber'
import { useLayoutEffect, useRef } from 'react'
import { type Mesh, Vector3 } from 'three'
import type { SwimPreview } from '../../application/swimPreview'
import { bindEditPointer } from '../editPointer'

type Props = { swim: SwimPreview, id?: string, select(id: string): void }

export function FishInput({ swim, id, select }: Props) {
  const canvas = useThree(state => state.gl.domElement)
  const camera = useThree(state => state.camera)
  const marker = useRef<Mesh>(null)
  const selected = swim.fish.find(fish => fish.id === id)

  useFrame(({ size }) => {
    const ring = marker.current!
    ring.visible = !!selected
    if (!selected) return
    ring.position.lerpVectors(selected.previous, selected.current, swim.alpha)
    ring.quaternion.copy(camera.quaternion)
    const pixel = 2 * ring.position.distanceTo(camera.position) / (size.height * camera.projectionMatrix.elements[5])
    ring.scale.setScalar(Math.max(swim.radius, 14 * pixel))
  })

  useLayoutEffect(() => {
    const center = new Vector3()
    return bindEditPointer(canvas, camera, ({ ray }) => {
      let nearest: string | undefined
      let distance = swim.radius ** 2
      for (const fish of swim.fish) {
        center.lerpVectors(fish.previous, fish.current, swim.alpha)
        const d = ray.distanceSqToPoint(center)
        if (d >= distance) continue
        nearest = fish.id
        distance = d
      }
      if (!nearest) return
      const target = nearest
      return { move() {}, finish(commit) { if (commit) select(target) } }
    })
  }, [canvas, camera, swim, select])

  return (
    <mesh name="selected-fish" ref={marker} visible={false} renderOrder={6}>
      <ringGeometry args={[0.92, 1, 48]} />
      <meshBasicMaterial color="#a3ffcf" transparent depthTest={false} depthWrite={false} toneMapped={false} fog={false} />
    </mesh>
  )
}
