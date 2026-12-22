import { useThree } from '@react-three/fiber'
import { useLayoutEffect, useRef } from 'react'
import { BufferGeometry, Mesh, type Raycaster, type Vector3 } from 'three'
import type { AquariumSession } from '../application/session'
import type { Terrain } from '../domain/tank/terrain'
import type { TerrainBrush } from '../domain/tank/terrainBrush'
import { bindEditPointer } from './editPointer'
import { updateTerrainCells } from './terrainGeometry'

export type TerrainActions = Pick<AquariumSession, 'beginTerrainStroke' | 'paintTerrain'>
type Props = { actions: TerrainActions, terrain: Terrain, brush: TerrainBrush }

function surfacePoint(ray: Raycaster, mesh: Mesh) {
  const hit = ray.intersectObject(mesh, false)[0]
  return hit?.face && hit.face.normal.y > 0 ? hit.point : null
}

export function TerrainInput({ actions, terrain, brush }: Props) {
  const canvas = useThree(state => state.gl.domElement)
  const camera = useThree(state => state.camera)
  const scene = useThree(state => state.scene)
  const ring = useRef<Mesh>(null)
  const radius = brush.radiusMm / 1000

  useLayoutEffect(() => {
    const floor = scene.getObjectByName('terrain')
    const scenery = scene.getObjectByName('scenery')
    if (!(floor instanceof Mesh) || !scenery) return
    const marker = ring.current!
    const circle = marker.geometry.getAttribute('position')
    const { left, right, back, front } = terrain.bounds
    const clampX = (x: number) => Math.max(left, Math.min(right, x))
    const clampZ = (z: number) => Math.max(back, Math.min(front, z))

    function show(point: Vector3 | null, heightAt = terrain.heightAt) {
      marker.visible = !!point
      if (!point) return
      marker.position.set(point.x, 0, point.z)
      // 수평 고리가 경사면에 파묻히지 않도록 테두리마다 지면을 샘플링한다.
      for (let i = 0; i < circle.count; i++) {
        const x = clampX(point.x + radius * circle.getX(i))
        const z = clampZ(point.z - radius * circle.getY(i))
        circle.setZ(i, heightAt(x, z))
      }
      circle.needsUpdate = true
    }

    return bindEditPointer(canvas, camera, ray => {
      const start = surfacePoint(ray, floor)
      if (!start) return
      const stroke = actions.beginTerrainStroke(brush)
      if (!stroke) return
      const geometry = floor.geometry
      const sculpt = brush.tool === 'raise' || brush.tool === 'lower'
      // 높이가 바뀌어도 같은 포인터가 다른 칸으로 밀리지 않게 처음 정점 위치만 복사한다.
      const target = sculpt ? new Mesh(new BufferGeometry()
        .setIndex(geometry.index)
        .setAttribute('position', geometry.getAttribute('position').clone()), floor.material) : floor
      const roots = sculpt ? scenery.children.filter(node => stroke.rootIds.has(node.name)) : []
      function alignRoots(heightAt: Terrain['heightAt']) {
        for (const { position } of roots) position.y = heightAt(position.x, position.z)
      }
      const paint = (point: Vector3 | null) => {
        if (point) {
          const changes = stroke.paint(clampX(point.x), clampZ(point.z))
          if (changes.length) {
            updateTerrainCells(geometry, terrain, changes, 'after')
            alignRoots(stroke.heightAt)
          }
        } else stroke.leave()
        show(point, stroke.heightAt)
      }
      canvas.style.cursor = 'crosshair'
      paint(start)
      return {
        move(ray) { paint(surfacePoint(ray, target)) },
        finish(commit) {
          if (target !== floor) target.geometry.dispose()
          if (!commit || !stroke.patch.cells.length || !actions.paintTerrain(stroke.patch)) {
            updateTerrainCells(geometry, terrain, stroke.patch.cells, 'before')
            alignRoots(terrain.heightAt)
          }
          show(null)
        },
      }
    }, ray => show(ray && surfacePoint(ray, floor)))
  }, [actions, brush, camera, canvas, radius, scene, terrain])

  return (
    <mesh ref={ring} name="terrain-brush" rotation-x={-Math.PI / 2} scale={[radius, radius, 1]}
      visible={false} frustumCulled={false} renderOrder={5}>
      <ringGeometry args={[0.93, 1, 64]} />
      <meshBasicMaterial color="#a3ffcf" transparent depthTest={false} depthWrite={false} toneMapped={false} fog={false} />
    </mesh>
  )
}
