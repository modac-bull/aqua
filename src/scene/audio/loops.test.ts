import { expect, test } from 'vitest'
import { createLoops, sampleRate } from './loops'

test('수면과 여과기 소리가 서로 다른 주기로 이어지고 합산해도 클리핑되지 않는다', () => {
  const [water, filter] = createLoops()
  expect(water.length).not.toBe(filter.length)
  let peakSum = 0
  for (const loop of [water, filter]) {
    let peak = 0, energy = 0, changes = 0
    const window = sampleRate / 20
    for (let i = 0; i < loop.length; i++) {
      peak = Math.max(peak, Math.abs(loop[i]))
      energy += loop[i] ** 2
      if (i > 0) changes += (loop[i] - loop[i - 1]) ** 2
      if ((i + 1) % window === 0) {
        expect(Math.sqrt(energy / window)).toBeGreaterThan(0.005)
        energy = 0
      }
    }
    const stepRms = Math.sqrt(changes / (loop.length - 1))
    expect(Math.abs(loop[0] - loop.at(-1)!)).toBeLessThan(2 * stepRms)
    peakSum += peak
  }
  expect(peakSum).toBeLessThan(1)
})
