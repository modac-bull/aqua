import { useFrame, useThree } from '@react-three/fiber'
import { useLayoutEffect, useRef } from 'react'
import { Group, Plane, Vector3, type Object3D } from 'three'
import type { AquariumSession } from '../application/session'
import type { Placement } from '../domain/tank/placement'
import type { Terrain } from '../domain/tank/terrain'
import { setPlacementPose } from './modelPlacement'
import { bindEditPointer } from './editPointer'

export type PlacementActions = {
  select(id: string | null): void
  move: AquariumSession['movePlacement']
}

type Props = {
  actions: PlacementActions
  selectedId?: string
  terrain: Terrain
  placements: readonly Placement[]
}

function owner(object: Object3D | null) {
  while (object && !object.userData.placementId) object = object.parent
  return object instanceof Group ? object : null
}

export function PlacementInput({ actions, selectedId, terrain, placements }: Props) {
  const canvas = useThree(state => state.gl.domElement)
  const camera = useThree(state => state.camera)
  const scene = useThree(state => state.scene)
  const handle = useRef<Group>(null)
  const selected = useRef<Group | null>(null)

  useLayoutEffect(() => {
    selected.current = selectedId ? owner(scene.getObjectByName('scenery')?.getObjectByName(selectedId) ?? null) : null
  }, [scene, selectedId, placements])

  // 가려진 뿌리도 잡을 수 있게 기준점에 화면 크기가 일정한 손잡이를 둔다.
  useFrame(({ size }) => {
    const marker = handle.current!
    const node = selected.current
    marker.visible = !!node
    if (!node) return
    node.getWorldPosition(marker.position)
    marker.quaternion.copy(camera.quaternion)
    marker.scale.setScalar(20 * marker.position.distanceTo(camera.position) / (size.height * camera.projectionMatrix.elements[5]))
  })

  useLayoutEffect(() => {
    const marker = handle.current!
    const plane = new Plane(new Vector3(0, 1, 0))
    const offset = new Vector3()
    const point = new Vector3()
    const { left, right, back, front } = terrain.bounds
    return bindEditPointer(canvas, camera, (ray, event) => {
      const root = scene.getObjectByName('scenery')
      if (!root) return
      const grab = marker.visible && ray.intersectObject(marker).length > 0
      const hit = grab ? null : ray.intersectObject(root)[0]
      const node = grab ? selected.current : owner(hit?.object ?? null)
      const item = placements.find(item => item.id === node?.name)
      if (!item || !node?.parent) return
      const parent = node.parent
      actions.select(item.id)
      // 드래그를 시작할 때만 돌·유목 모델을 모은다. 같은 그룹의 활착 수초는 제외한다.
      const surfaces = item.parentId ? root.children
        .filter(group => group.userData.assetId === 'rock-a' || group.userData.assetId === 'wood-a')
        .flatMap(group => group.children.filter(child => !child.userData.placementId)) : []
      plane.constant = -(hit?.point.y ?? marker.position.y)
      offset.copy(hit?.point ?? ray.ray.intersectPlane(plane, point) ?? marker.position).sub(node.position)
      canvas.style.cursor = 'grabbing'
      let valid = false
      const restore = () => {
        if (node.parent !== parent) parent.add(node)
        setPlacementPose(node, item.pose)
      }

      return {
        move(ray, next) {
          valid = false
          if (Math.hypot(next.clientX - event.clientX, next.clientY - event.clientY) < 3) {
            restore()
            canvas.style.cursor = 'grabbing'
            return
          }
          if (item.parentId === null) {
            if (ray.ray.intersectPlane(plane, point)) {
              const { x, z } = point.sub(offset)
              if (x >= left && x <= right && z >= back && z <= front) {
                node.position.set(x, terrain.heightAt(x, z), z)
                valid = true
              }
            }
          } else {
            const hit = ray.intersectObjects(surfaces)[0]
            const target = owner(hit?.object ?? null)
            if (target) {
              if (node.parent !== target) target.add(node)
              node.position.copy(target.worldToLocal(hit.point))
              valid = true
            }
          }
          if (!valid) restore()
          canvas.style.cursor = valid ? 'grabbing' : 'not-allowed'
        },
        finish(commit) {
          if (!commit || !valid || !actions.move(item.id, node.parent?.userData.placementId ?? null, node.position.toArray())) {
            restore()
          }
        },
      }
    })
  }, [actions, camera, canvas, placements, scene, terrain])

  return (
    <group ref={handle} visible={false}>
      <mesh renderOrder={5}>
        <circleGeometry args={[1, 32]} />
        <meshBasicMaterial color="#102d24" transparent opacity={0.8} depthTest={false} depthWrite={false} fog={false} />
      </mesh>
      <mesh renderOrder={6}>
        <ringGeometry args={[0.65, 0.92, 32]} />
        <meshBasicMaterial color="#a3ffcf" transparent depthTest={false} depthWrite={false} toneMapped={false} fog={false} />
      </mesh>
    </group>
  )
}
