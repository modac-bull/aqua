const frameMs = 1000 / 30
const periodMs = 60_000

export function createWaterClock() {
  const phase = { value: 0 }
  let previous: number | undefined
  let elapsed = 0
  let next = 0

  function tick(now: number) {
    if (!Number.isFinite(now)) return false
    if (previous === undefined) {
      previous = now
      next = now + frameMs
      return false
    }
    if (now + 0.1 < next) return false
    // 긴 정지 뒤에는 밀린 프레임을 몰아 그리지 않고 위상 변화도 제한한다.
    elapsed = (elapsed + Math.min(100, now - previous)) % periodMs
    previous = now
    next += frameMs * (1 + Math.floor((now + 0.1 - next) / frameMs))
    phase.value = (elapsed / periodMs) * 2 * Math.PI
    return true
  }

  function suspend() {
    previous = undefined
  }

  return { phase, tick, suspend }
}
