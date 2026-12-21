import { expect, test, type Page } from '@playwright/test'

declare global {
  interface Window {
    audioContexts: AudioContext[]
    sources: AudioBufferSourceNode[]
    meter: AnalyserNode
  }
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    window.audioContexts = []
    window.sources = []
    window.AudioContext = class extends AudioContext {
      constructor() {
        super()
        window.audioContexts.push(this)
      }
      createGain() {
        const output = super.createGain()
        window.meter = this.createAnalyser()
        output.connect(window.meter)
        return output
      }
      createBufferSource() {
        const source = super.createBufferSource()
        window.sources.push(source)
        return source
      }
    }
  })
})

test.afterEach(async ({ page }) => {
  expect(await page.pageErrors()).toEqual([])
  expect((await page.consoleMessages()).filter(message => message.type() === 'error')).toEqual([])
})

async function visibility(page: Page, hidden: boolean) {
  await page.evaluate(value => {
    Object.defineProperty(document, 'hidden', { configurable: true, value })
    document.dispatchEvent(new Event('visibilitychange'))
  }, hidden)
}

function state(page: Page) {
  return page.evaluate(() => window.audioContexts.map(context => context.state))
}

async function expectSound(page: Page) {
  await expect.poll(() => page.evaluate(() => {
    const samples = new Float32Array(window.meter.fftSize)
    window.meter.getFloatTimeDomainData(samples)
    return Math.max(...samples)
  })).toBeGreaterThan(0.01)
}

test('직접 켠 환경음만 탭 복귀 시 이어지고 음소거와 빠른 전환에도 루프가 중복되지 않는다', async ({ page }) => {
  await page.goto('/')
  const button = page.getByRole('button', { name: '환경음' })
  await expect(button).toHaveAttribute('aria-pressed', 'false')
  await visibility(page, true)
  await visibility(page, false)
  expect(await state(page)).toEqual([])

  await button.press('Enter')
  await expectSound(page)
  await page.evaluate(() => window.dispatchEvent(new Event('pagehide')))
  await expect.poll(() => state(page)).toEqual(['suspended'])
  await page.evaluate(() => window.dispatchEvent(new Event('pageshow')))
  await expect.poll(() => state(page)).toEqual(['running'])
  await visibility(page, true)
  await expect.poll(() => state(page)).toEqual(['suspended'])
  await visibility(page, false)
  await expect.poll(() => state(page)).toEqual(['running'])
  await button.click()
  await expect.poll(() => state(page)).toEqual(['suspended'])
  await visibility(page, true)
  await visibility(page, false)
  await expect(button).toHaveAttribute('aria-pressed', 'false')
  expect(await state(page)).toEqual(['suspended'])

  await button.click()
  await button.evaluate((element: HTMLButtonElement) => {
    element.click()
    element.click()
  })
  await expect(button).toHaveAttribute('aria-pressed', 'true')
  await expectSound(page)
  expect(await state(page)).toEqual(['running'])
  expect(await page.evaluate(() => window.sources.map(s => s.loop))).toEqual([true, true])
})

test('오디오 시작 거부 후 재시도하고 개발 모드에서 재마운트하면 이전 소리가 닫힌다', async ({ page }, info) => {
  await page.goto(info.project.name === 'dev' ? '/tests/e2e/audio.html' : '/')
  await page.evaluate(() => {
    const resume = AudioContext.prototype.resume
    AudioContext.prototype.resume = () => {
      AudioContext.prototype.resume = resume
      return Promise.reject(new Error('오디오 차단'))
    }
  })
  const button = page.getByRole('button', { name: '환경음' })
  await page.mouse.move(400, 300)
  await button.click()
  await expect(button).toContainText('재시도')
  await expect.poll(() => state(page)).toEqual(['closed'])
  if (info.project.name === 'production') {
    // 실제 감상 화면에서는 재시도 전에 도구가 자동으로 숨겨질 수 있다.
    await expect(page.locator('.view-controls')).toBeHidden({ timeout: 7000 })
    await page.mouse.move(420, 320)
  }
  await button.click()
  await expectSound(page)
  if (info.project.name === 'dev') {
    await page.getByRole('button', { name: '다시 시작' }).click()
    await expect.poll(() => state(page)).toEqual(['closed', 'closed'])
    await button.click()
    await expectSound(page)
    await expect.poll(() => state(page)).toEqual(['closed', 'closed', 'running'])
    expect(await page.evaluate(() => window.sources.filter(s => s.context.state === 'running').length)).toBe(2)
  }
})
