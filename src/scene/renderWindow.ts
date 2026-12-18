const windowMs = 60_000

type Segment = { visible: boolean, startMs: number, times: number[] }

export function createRenderWindow(startMs: number) {
  if (!Number.isFinite(startMs) || startMs < 0) throw new RangeError('시작 시각이 잘못되었습니다.')
  let lastMs = startMs
  let current: Segment = { visible: true, startMs, times: [] }
  const segments = [current]

  function advance(nowMs: number) {
    if (!Number.isFinite(nowMs) || nowMs < lastMs) return false
    lastMs = nowMs
    const cutoff = nowMs - windowMs
    while (segments.length > 1 && segments[1].startMs <= cutoff) segments.shift()
    // 첫 구간만 60초 경계와 겹칠 수 있다.
    const first = segments[0]
    first.startMs = Math.max(first.startMs, cutoff)
    while (first.times[0] <= cutoff) first.times.shift()
    return true
  }

  function record(nowMs: number) {
    if (advance(nowMs)) current.times.push(nowMs)
  }

  function setVisible(visible: boolean, nowMs: number) {
    if (!advance(nowMs) || current.visible === visible) return
    current = { visible, startMs: nowMs, times: [] }
    segments.push(current)
  }

  function sample(nowMs: number) {
    advance(nowMs)
    let hiddenMs = 0
    let frames = 0
    let hiddenFrames = 0
    const intervals: number[] = []
    for (const [i, segment] of segments.entries()) {
      const { times } = segment
      if (!segment.visible) {
        hiddenMs += (segments[i + 1]?.startMs ?? lastMs) - segment.startMs
        hiddenFrames += times.length
        continue
      }
      frames += times.length
      for (let j = 1; j < times.length; j++) intervals.push(times[j] - times[j - 1])
    }
    intervals.sort((a, b) => a - b)
    const p95Ms = intervals.length ? intervals[Math.ceil(intervals.length * 0.95) - 1] : null
    const activeMs = lastMs - segments[0].startMs - hiddenMs
    return { activeMs, hiddenMs, frames, hiddenFrames, p95Ms }
  }

  return { record, setVisible, sample }
}
