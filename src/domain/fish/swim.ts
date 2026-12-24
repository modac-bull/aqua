import { randomFor } from '../random'
import type { FishModel } from '../tank/catalog'
import type { Terrain } from '../tank/terrain'
import type { Motion } from './steering'

export type SwimPose = {
  yaw: number
  pitch: number
  phase: number
  amplitude: number
  bend: number
}

export function initialSwimPose(seed: number, id: string, terrain: Terrain, species: FishModel) {
  // 고요한 숲의 기본 열 마리는 목록 순서가 바뀌어도 원래 정면 구도에서 출발한다.
  if (species.id === 'neon-tetra' && /^f([1-9]|10)$/.test(id)) {
    const i = Number(id.slice(1)) - 1
    const phase = 2 * Math.PI * ((seed * 0.137 + i * 0.618) % 1)
    return {
      x: (i % 4 - 1.5) * 0.061 + 0.014 * Math.cos(phase),
      y: 0.19 + Math.floor(i / 4) * 0.045 + 0.011 * Math.sin(phase),
      z: 0.112 + 0.011 * Math.sin(phase),
      phase,
    }
  }
  const random = randomFor(seed, `${id}:swim`)
  const { bounds } = terrain
  const x = (random() - 0.5) * (bounds.right - bounds.left) * 0.75
  const offset = random() - 0.5
  const z = species.level === 'bottom' ? (0.5 + 0.3 * random()) * bounds.front
    : (random() - 0.5) * (bounds.front - bounds.back) * 0.7
  const y = species.level === 'bottom' ? terrain.heightAt(x, z) + 0.032
    : (species.level + offset * 0.36) * bounds.surface
  return { x, y, z, phase: random() * 2 * Math.PI }
}

function headingDelta(yaw: number, vx: number, vz: number) {
  const diff = Math.atan2(-vz, vx) - yaw
  return Math.atan2(Math.sin(diff), Math.cos(diff))
}

// 급선회 중 몸이 돌아서기 전에 꼬리 쪽으로 가속하지 않도록 한다.
export function limitSlip(previous: Motion & SwimPose, next: Motion) {
  // 모서리에서 거의 멈췄을 때는 어느 방향으로든 출발할 수 있어야 한다.
  if (Math.hypot(previous.vx, previous.vz) <= 0.001) return
  const delta = headingDelta(previous.yaw, next.vx, next.vz)
  const limit = Math.PI / 4
  if (Math.abs(delta) <= limit) return
  const yaw = previous.yaw + Math.sign(delta) * limit
  const speed = Math.hypot(next.vx, next.vz)
  next.vx = Math.cos(yaw) * speed
  next.vz = -Math.sin(yaw) * speed
}

// +X가 머리 방향이다. 속도는 m/s, 각도는 rad, 꼬리 변위는 m로 계산한다.
export function advancePose(pose: SwimPose, vx: number, vy: number, vz: number, seconds: number) {
  const horizontal = Math.hypot(vx, vz)
  const speed = Math.hypot(horizontal, vy)
  if (!(seconds > 0) || !Number.isFinite(seconds) || !Number.isFinite(speed)) return

  const turnLimit = 3 * seconds
  let turn = 0
  if (horizontal > 0.0001) {
    const shortest = headingDelta(pose.yaw, vx, vz)
    turn = Math.max(-turnLimit, Math.min(turnLimit, shortest))
    pose.yaw += turn
  }
  if (speed > 0.0001) {
    const tilt = Math.atan2(vy, horizontal) - pose.pitch
    pose.pitch += Math.max(-seconds, Math.min(seconds, tilt))
  }

  // 위상을 누적해 감속할 때 파형이 되감기지 않도록 한다.
  const effort = Math.min(1, speed / 0.1)
  const follow = 1 - Math.exp(-9 * seconds)
  pose.phase += seconds * 2 * Math.PI * (0.65 + effort * 2.8)
  pose.amplitude += (0.00045 + effort * 0.004 - pose.amplitude) * follow
  pose.bend += (-0.0035 * turn / turnLimit - pose.bend) * follow
}
