// save-v1.schema.json에서 자동 생성합니다. 변경 후 npm run generate:save를 실행하세요.

/**
 * @minItems 3
 * @maxItems 3
 */
export type Xyz = [number, number, number]

export interface SaveV1 {
  schemaVersion: 1
  catalogVersion: 1
  asOfUnixMs: number
  clock: Clock
  tank: Tank
  ecosystem: Ecosystem
  care: Care
}
export interface Clock {
  elapsedSec: number
  remainderMs: number
  speed: 1 | 5 | 10 | 60
  paused: boolean
  offline: 'freeze' | 'cap24h'
}
export interface Tank {
  id: string
  name: string
  preset: 'nano30' | 'standard60' | 'wide90'
  waterHeightMm: number
  seed: number
  terrain: Terrain
  /**
   * @minItems 0
   * @maxItems 128
   */
  hardscape: Hardscape[]
  /**
   * @minItems 0
   * @maxItems 512
   */
  plants: Plant[]
  /**
   * @minItems 0
   * @maxItems 128
   */
  fish: Fish[]
}
export interface Terrain {
  cols: number
  rows: number
  /**
   * @minItems 4
   * @maxItems 16641
   */
  heightMm: [number, number, number, number, ...number[]]
  /**
   * @minItems 4
   * @maxItems 16641
   */
  substrate: [
    'soil' | 'sand' | 'gravel',
    'soil' | 'sand' | 'gravel',
    'soil' | 'sand' | 'gravel',
    'soil' | 'sand' | 'gravel',
    ...('soil' | 'sand' | 'gravel')[]
  ]
}
export interface Hardscape {
  id: string
  kind: 'rock' | 'wood'
  assetId: string
  pose: Pose
}
export interface Pose {
  positionM: Xyz
  /**
   * @minItems 3
   * @maxItems 3
   */
  rotationXYZRad: [number, number, number]
  scale: number
}
export interface Plant {
  id: string
  assetId: string
  pose: Pose
  parentId: string | null
  growth: number
}
export interface Fish {
  id: string
  speciesId: 'neon-tetra' | 'guppy' | 'corydoras'
  ageSec: number
  satiety: number
  stress: number
}
export interface Ecosystem {
  temperatureC: number
  organicMg: number
  nutrientMg: number
  filterCapacityMgPerHour: number
}
export interface Care {
  lightStartMin: number
  lightDurationMin: number
  lightIntensity: number
  autoFeed: boolean
  feedAtMin: number
}
