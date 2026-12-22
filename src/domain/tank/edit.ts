import type { Pose, Xyz } from '../../contracts/generated/save-v1'
import { placementScale } from './catalog'
import type { TankContents } from './placement'
import type { Terrain } from './terrain'

export type PlacementItem = TankContents['hardscape' | 'plants'][number]
type Layout = { terrain: Terrain, items: readonly PlacementItem[] }

export function moveItem(
  { terrain, items }: Layout, item: PlacementItem, parentId: string | null, target: Readonly<Xyz>,
): PlacementItem | null {
  if (!Array.isArray(target) || target.length !== 3) return null
  const [x, y, z] = target
  if (![x, y, z].every(value => Number.isFinite(value) && Math.abs(value) <= 2)) return null
  // 지면형은 높이를 다시 계산하고, 활착형은 맞닿은 부모 표면의 로컬 좌표를 쓴다.
  const attached = 'parentId' in item && item.parentId !== null
  if (attached) {
    if (!items.some(parent => parent.id === parentId && 'kind' in parent)) return null
  } else {
    const { left, right, back, front } = terrain.bounds
    if (parentId !== null || x < left || x > right || z < back || z > front) return null
  }
  const positionM: Xyz = [x, attached ? y : terrain.heightAt(x, z), z]
  if ((!attached || item.parentId === parentId) && positionM.every((v, i) => v === item.pose.positionM[i])) return null
  const pose = { ...item.pose, positionM }
  return attached ? { ...item, pose, parentId } : { ...item, pose }
}

export function rotateItem(item: PlacementItem, radians: number): PlacementItem | null {
  const turn = 2 * Math.PI
  if (!Number.isFinite(radians) || radians % turn === 0) return null
  const [x, y, z] = item.pose.rotationXYZRad
  const yaw = (y + (radians % turn)) % turn
  if (yaw === y) return null
  return { ...item, pose: { ...item.pose, rotationXYZRad: [x, yaw, z] } }
}

export function scaleItem(item: PlacementItem, scale: number): PlacementItem | null {
  const { min, max } = placementScale
  if (!Number.isFinite(scale) || scale < min || scale > max || scale === item.pose.scale) return null
  return { ...item, pose: { ...item.pose, scale } }
}

function copyPose({ positionM, rotationXYZRad, scale }: Pose): Pose {
  return { positionM: [...positionM], rotationXYZRad: [...rotationXYZRad], scale }
}

export function duplicateItems({ terrain, items }: Layout, id: string, nextId: () => string) {
  const item = items.find(item => item.id === id)
  if (!item) return null
  const children = items.filter(child => 'parentId' in child && child.parentId === id)
  const hardscape = items.filter(item => 'kind' in item).length
  const plants = items.length - hardscape
  if ('kind' in item ? hardscape >= 128 || plants + children.length > 512 : plants >= 512) return null

  const copy = { ...item, id: nextId(), pose: copyPose(item.pose) }
  if ('kind' in copy || copy.parentId === null) {
    const [x, , z] = copy.pose.positionM
    const offset = x + 0.025 <= terrain.bounds.right ? x + 0.025 : x - 0.025
    copy.pose.positionM = [offset, terrain.heightAt(offset, z), z]
  }
  const attached = children.map(child => ({ ...child, id: nextId(), parentId: copy.id, pose: copyPose(child.pose) }))
  return [copy, ...attached]
}
