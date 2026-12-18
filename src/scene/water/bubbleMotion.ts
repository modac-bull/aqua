import { Matrix4, type InstancedMesh } from 'three'
import type { Terrain } from '../../domain/tank/terrain'

export const bubbleCount = 20

export function createBubbleMotion(terrain: Terrain) {
  const { left, right, front, surface } = terrain.bounds
  const transform = new Matrix4()
  const paths = Array.from({ length: bubbleCount }, (_, i) => {
    const x = i % 4 === 3 ? right * 0.72 : left * 0.42
    const z = front * (0.34 + 0.08 * Math.sin(i * 7))
    return { x, z, start: terrain.heightAt(x, z), cycles: 13 + i * 7 % 15 }
  })

  return (mesh: InstancedMesh, phase: number) => {
    for (let i = 0; i < paths.length; i++) {
      const { x, z, start, cycles } = paths[i]
      // 물 시계 한 주기 안에 정수 번 상승하고, 수면에 닿은 슬롯은 시작점으로 되돌린다.
      const progress = (phase / (2 * Math.PI) * cycles + i * 0.618) % 1
      const y = start + (surface - start) * progress
      const sway = Math.sin(i + phase * 8) * 0.012 + Math.sin(phase * 49 + i * 4) * 0.003
      const diameter = Math.min(0.0016 + (cycles - 13) * 0.00022, 2 * (surface - y), 2 * (y - start))
      transform.makeScale(diameter, diameter, 1).setPosition(x + sway * (0.25 + progress), y, z)
      mesh.setMatrixAt(i, transform)
    }
    mesh.instanceMatrix.needsUpdate = true
  }
}
