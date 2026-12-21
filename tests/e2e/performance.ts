import { appendFileSync } from 'node:fs'
import { expect, type Page } from '@playwright/test'
import { createRenderWindow } from '../../src/scene/renderWindow'

export async function measurePerformance(page: Page, chrome: string, minutes: number, report: string) {
  const probe = await page.evaluateHandle(() => {
    const scene = window.observedScene!
    const previous = scene.onAfterRender
    const start = performance.now() + 120_000
    const times: number[] = []
    const state = { start, times, hidden: document.hidden, losses: 0, calls: 0, triangles: 0, textures: 0, geometries: 0 }
    document.addEventListener('visibilitychange', () => { state.hidden ||= document.hidden })
    document.querySelector('canvas')!.addEventListener('webglcontextlost', () => { state.losses++ })
    scene.onAfterRender = function (...args) {
      previous.apply(this, args)
      times.push(performance.now())
      const { render, memory } = args[0].info
      state.calls = render.calls
      state.triangles = render.triangles
      state.textures = memory.textures
      state.geometries = memory.geometries
    }
    return state
  })
  for (const minute of [5, 15, 30, 60]) {
    if (minute > minutes) break
    const { times, end, ...metrics } = await probe.evaluate(async (state, minute) => {
      const end = state.start + minute * 60_000
      await new Promise(resolve => setTimeout(resolve, end - performance.now()))
      // 브라우저 밖으로는 관측점 직전 60초의 렌더 시각만 전달한다.
      const times = state.times.splice(0).filter(t => t > end - 60_000 && t <= end)
      return { ...state, times, end }
    }, minute)
    const sample = createRenderWindow(end - 60_000)
    times.forEach(sample.record)
    const { frames, p95Ms } = sample.sample(end)
    const row = { chrome, minute, frames, fps: frames / 60, p95Ms, ...metrics }
    console.log(row)
    appendFileSync(report, JSON.stringify(row) + '\n')
    expect(metrics.hidden, '탭이 숨겨져 활성 표본을 사용할 수 없습니다.').toBe(false)
    expect(metrics.losses).toBe(0)
    expect(frames).toBeGreaterThan(1)
  }
}
