import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { LinearFilter, LinearMipmapLinearFilter, RepeatWrapping } from 'three'
import type { Terrain } from '../domain/tank/terrain'
import { syncTerrain, terrainGeometry } from './terrainGeometry'
import { causticTexture } from './water/caustics'
import { caustics, type WaterPhase } from './water/shaders'

const size = 256

// 입자가 가장자리에 걸치면 반대쪽에도 그려 타일의 이음매를 숨긴다.
function grainPixels() {
  const pixels = new Uint8Array(size * size * 4).fill(30)
  let state = 42
  const random = () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0
    return state / 2 ** 32
  }
  for (let i = 0; i < 4500; i++) {
    const x = Math.floor(random() * size)
    const y = Math.floor(random() * size)
    const radius = 1.5 + random() * 2.5
    const tint = 110 + random() * 145
    for (let dz = -4; dz <= 4; dz++) {
      for (let dx = -4; dx <= 4; dx++) {
        const d = (dx * dx + dz * dz) / (radius * radius)
        if (d >= 1) continue
        const row = (y + dz + size) % size
        const col = (x + dx + size) % size
        const offset = (row * size + col) * 4
        pixels.fill(tint * (1 - 0.8 * d), offset, offset + 3)
      }
    }
  }
  for (let i = 3; i < pixels.length; i += 4) pixels[i] = 255
  return pixels
}

type TerrainProps = { terrain: Terrain, causticPhase?: WaterPhase }

export function TerrainMesh({ terrain, causticPhase }: TerrainProps) {
  const [geometry] = useState(() => terrainGeometry(terrain))
  const previous = useRef(terrain)
  const grains = useMemo(() => grainPixels(), [])
  const pattern = useMemo(() => causticPhase && causticTexture(), [causticPhase])
  useLayoutEffect(() => {
    if (previous.current !== terrain) syncTerrain(geometry, previous.current, terrain)
    previous.current = terrain
  }, [geometry, terrain])
  useEffect(() => () => geometry.dispose(), [geometry])
  useEffect(() => () => pattern?.dispose(), [pattern])
  return (
    <mesh name="terrain" geometry={geometry} receiveShadow>
      <meshStandardMaterial
        vertexColors roughness={1}
        onBeforeCompile={causticPhase && pattern && (shader => caustics(shader, causticPhase, pattern, terrain.bounds.surface))}
      >
        <dataTexture
          attach="map" args={[grains, size, size]} wrapS={RepeatWrapping} wrapT={RepeatWrapping}
          magFilter={LinearFilter} minFilter={LinearMipmapLinearFilter} anisotropy={4}
          generateMipmaps needsUpdate
        />
      </meshStandardMaterial>
    </mesh>
  )
}
