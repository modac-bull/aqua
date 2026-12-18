export type FrameRate = 20 | 30 | 60

const periodMs = 60_000

export function createWaterClock(advanceSwim?: (ms: number) => void) {
  const phase = { value: 0 }
  let frameMs = 1000 / 30
  let previous: number | undefined
  let pending: number | undefined
  let elapsed = 0
  let next = 0

  function setFrameRate(fps: FrameRate) {
    if (frameMs === 1000 / fps) return
    frameMs = 1000 / fps
    if (previous !== undefined) next = previous + frameMs
  }

  function tick(now: number) {
    if (!Number.isFinite(now)) return false
    if (previous === undefined) {
      previous = now
      next = now + frameMs
      return false
    }
    if (pending !== undefined || now + 0.1 < next) return false
    pending = now
    return true
  }

  // 예약과 실제 그리기 사이에 숨겨진 프레임은 물과 유영에 반영하지 않는다.
  function advance() {
    if (pending === undefined || previous === undefined) return
    const now = pending
    pending = undefined
    // 긴 정지 뒤에는 밀린 프레임을 몰아 그리지 않고 위상 변화도 제한한다.
    const delta = Math.min(100, now - previous)
    elapsed = (elapsed + delta) % periodMs
    // 프레임 간격을 따로 반올림하면 같은 시각에도 유영 틱이 달라진다.
    advanceSwim?.(Math.floor(now) - Math.floor(previous))
    previous = now
    next += frameMs * (1 + Math.floor((now + 0.1 - next) / frameMs))
    phase.value = (elapsed / periodMs) * 2 * Math.PI
  }

  function suspend() {
    pending = undefined
    previous = undefined
  }

  return { phase, tick, advance, suspend, setFrameRate }
}
