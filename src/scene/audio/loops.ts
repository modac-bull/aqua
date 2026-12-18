export const sampleRate = 24000

export function createLoops() {
  let state = 42
  const random = () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0
    return state / 2 ** 32
  }

  // 끝부분부터 필터를 예열해 시작점에서도 같은 물 흐름이 이어지게 한다.
  function flow(seconds: number, rate: number, level: number) {
    const samples = new Float32Array(seconds * sampleRate)
    for (let i = 0; i < samples.length; i++) samples[i] = random() - 0.5
    let fast = 0, smooth = 0, slow = 0
    for (let i = -sampleRate / 8; i < samples.length; i++) {
      fast += rate * (samples[i < 0 ? samples.length + i : i] - fast)
      smooth += rate * (fast - smooth)
      slow += rate / 6 * (smooth - slow)
      if (i >= 0) samples[i] = level * (smooth - slow)
    }
    return samples
  }

  const water = flow(11, 0.45, 0.13)
  // 작은 기포가 터질 때 높아지며 사라지는 공명음을 루프 경계에 걸쳐 더한다.
  for (let drop = 0; drop < 1800; drop++) {
    const start = Math.floor(random() * water.length)
    const frequency = 450 + random() ** 2 * 2100
    const step = 2 * Math.PI * frequency / sampleRate
    const duration = Math.floor(sampleRate * (0.012 + random() * 0.024))
    const level = 0.005 + 0.024 * random() ** 2
    for (let i = 0; i < duration; i++) {
      const t = i / duration
      const phase = step * i * (1 + 0.12 * t)
      const decay = (1 - t) ** 2
      water[(start + i) % water.length] += level * 12 * t * decay * decay * Math.sin(phase)
    }
  }

  const filter = flow(7, 0.06, 0.32)
  for (let i = 0; i < filter.length; i++) {
    const cycle = 2 * Math.PI * i / filter.length
    const motor = 2 * Math.PI * 60 * i / sampleRate + 0.3 * Math.sin(3 * cycle)
    filter[i] += 0.009 * Math.sin(motor) + 0.005 * Math.sin(2 * motor)
  }

  return [water, filter] as const
}
