import type { Fish, Hardscape, Plant } from '../../contracts/generated/save-v1'

export type ModelId = 'rock-a' | 'wood-a' | 'carpet-a' | 'stem-a' | 'anubias-a'
export type ModelCatalog = Readonly<Partial<Record<ModelId, string>>>
export type TankContents = {
  hardscape: (Hardscape & { assetId: ModelId })[]
  plants: (Plant & { assetId: ModelId })[]
  fish: Fish[]
}

type XYZ = readonly [number, number, number]

export type Placement = Readonly<{
  id: string
  assetId: ModelId
  // parentId가 있으면 부모 기준 로컬 좌표, 없으면 수조 기준 월드 좌표다.
  parentId: string | null
  pose: Readonly<{ positionM: XYZ, rotationXYZRad: XYZ, scale: number }>
}>
