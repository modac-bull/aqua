import { useThree } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import type { Mesh } from 'three'
import type { TankBounds } from '../domain/tank/dimensions'

const radius = 0.016
const inset = radius + 0.002

export function TransparencyProbe({ tank }: { tank: TankBounds }) {
  const ref = useRef<Mesh>(null)
  const invalidate = useThree(state => state.invalidate)

  useEffect(() => {
    const { position } = ref.current!
    const x = tank.right - inset
    const z = tank.front - inset
    function move(event: KeyboardEvent) {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
      switch (event.key) {
        case 'ArrowLeft': position.x = Math.max(-x, position.x - x / 4); break
        case 'ArrowRight': position.x = Math.min(x, position.x + x / 4); break
        case 'ArrowUp': position.z = Math.max(-z, position.z - z / 2); break
        case 'ArrowDown': position.z = Math.min(z, position.z + z / 2); break
        default: return
      }
      event.preventDefault()
      invalidate()
    }
    window.addEventListener('keydown', move)
    return () => window.removeEventListener('keydown', move)
  }, [invalidate, tank])

  return (
    <mesh ref={ref} name="transparency-probe" position={[0, tank.surface - inset, 0]}>
      <sphereGeometry args={[radius, 32, 20]} />
      <meshBasicMaterial color="#ff5434" opacity={0.72} transparent depthWrite={false} toneMapped={false} />
    </mesh>
  )
}
