import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { DynamicDrawUsage, SRGBColorSpace, type InstancedMesh } from 'three'
import type { Terrain } from '../../domain/tank/terrain'
import { bubbleCount, createBubbleMotion } from './bubbleMotion'
import type { WaterPhase } from './shaders'

function bubbleImage() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 64
  const ctx = canvas.getContext('2d')!
  const rim = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
  rim.addColorStop(0, '#c9fff30a')
  rim.addColorStop(0.56, '#18433930')
  rim.addColorStop(0.82, '#cefff5a8')
  rim.addColorStop(0.94, '#eaffffce')
  rim.addColorStop(1, '#92b9ae00')
  ctx.fillStyle = rim
  ctx.fillRect(0, 0, 64, 64)
  ctx.fillStyle = '#ffffff'
  ctx.beginPath()
  ctx.ellipse(21, 16, 11, 6, -0.6, 0, 2 * Math.PI)
  ctx.fill()
  return canvas
}

export function Bubbles({ terrain, phase }: { terrain: Terrain, phase: WaterPhase }) {
  const mesh = useRef<InstancedMesh>(null)
  const update = useMemo(() => createBubbleMotion(terrain), [terrain])
  const image = useMemo(() => bubbleImage(), [])
  useFrame(() => update(mesh.current!, phase.value))

  return (
    <instancedMesh
      name="bubbles" ref={mesh} args={[undefined, undefined, bubbleCount]}
      instanceMatrix-usage={DynamicDrawUsage} frustumCulled={false}
    >
      <planeGeometry />
      <meshBasicMaterial transparent depthWrite={false} toneMapped={false}>
        <canvasTexture attach="map" args={[image]} colorSpace={SRGBColorSpace} />
      </meshBasicMaterial>
    </instancedMesh>
  )
}
