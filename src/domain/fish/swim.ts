export type SwimPose = {
  yaw: number
  pitch: number
  phase: number
  amplitude: number
  bend: number
}

// +X가 머리 방향이다. 속도는 m/s, 각도는 rad, 꼬리 변위는 m로 계산한다.
export function advancePose(pose: SwimPose, vx: number, vy: number, vz: number, seconds: number) {
  const horizontal = Math.hypot(vx, vz)
  const speed = Math.hypot(horizontal, vy)
  if (!(seconds > 0) || !Number.isFinite(seconds) || !Number.isFinite(speed)) return

  const turnLimit = 3 * seconds
  let turn = 0
  if (horizontal > 0.0001) {
    const diff = Math.atan2(-vz, vx) - pose.yaw
    const shortest = Math.atan2(Math.sin(diff), Math.cos(diff))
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
