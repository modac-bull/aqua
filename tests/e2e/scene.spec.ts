import { expect, test, type Locator } from '@playwright/test'

test.beforeEach(async ({ page, baseURL }) => {
  await page.route('**/*', route => new URL(route.request().url()).origin === baseURL
    ? route.continue()
    : route.abort())
})

test.afterEach(async ({ page }) => {
  expect(await page.pageErrors()).toEqual([])
  const errors = (await page.consoleMessages()).filter(message => message.type() === 'error')
  expect(errors.map(message => message.text())).toEqual([])
})

async function checkScene(canvas: Locator, width: number, height: number) {
  await expect(canvas).toHaveJSProperty('width', width)
  await expect(canvas).toHaveJSProperty('height', height)
  await expect(canvas).toHaveCSS('width', `${width}px`)
  await expect(canvas).toHaveCSS('height', `${height}px`)

  // 합성된 화면에서 두 메시의 색을 찾는다. 빈 캔버스와 배경 그라데이션은 통과하지 않는다.
  await expect.poll(async () => {
    const png = await canvas.screenshot()
    return canvas.evaluate(async (_, data) => {
      const image = new Image()
      image.src = 'data:image/png;base64,' + data
      await image.decode()
      const ctx = new OffscreenCanvas(64, 64).getContext('2d')!
      ctx.drawImage(image, 0, 0, 64, 64)
      const rgba = ctx.getImageData(0, 0, 64, 64).data
      let teal = 0
      let amber = 0
      for (let i = 0; i < rgba.length; i += 4) {
        const [r, g, b] = rgba.subarray(i, i + 3)
        if (g > 130 && g > r + 35 && b > 100) teal++
        if (r > 180 && r > g + 30 && b < 130) amber++
      }
      return { knot: teal > 100, sphere: amber > 3 }
    }, png.toString('base64'))
  }).toEqual({ knot: true, sphere: true })
}

test('기본 장면과 세로 리사이즈 후 두 메시가 보인다', async ({ page }, info) => {
  await page.goto('/')
  const canvas = page.locator('canvas')
  await checkScene(canvas, 1280, 720)
  await expect(page.locator('output')).toHaveCount(0)
  await canvas.screenshot({ path: info.outputPath('m0.png') })

  await page.setViewportSize({ width: 480, height: 800 })
  await checkScene(canvas, 480, 800)
})

test('개발 모드에서만 실제 렌더 프레임 수가 증가한다', async ({ page }, info) => {
  await page.goto('/?debug')
  const frames = page.locator('output')
  await expect(page.locator('canvas')).toHaveJSProperty('width', 1280)
  if (info.project.name === 'production') {
    await expect(frames).toHaveCount(0)
    return
  }
  await expect(frames).toHaveText(/^[1-9]\d*$/)
  const before = Number(await frames.textContent())
  await page.setViewportSize({ width: 960, height: 540 })
  await expect.poll(async () => Number(await frames.textContent())).toBeGreaterThan(before)
})

for (const failure of ['null', 'throw']) {
  test(`WebGL 2 초기화 실패 시 복구 방법을 안내한다 (${failure})`, async ({ page }) => {
    await page.addInitScript(mode => {
      HTMLCanvasElement.prototype.getContext = new Proxy(HTMLCanvasElement.prototype.getContext, {
        apply(getContext, canvas, args) {
          if (args[0] !== 'webgl2') return Reflect.apply(getContext, canvas, args)
          if (mode === 'throw') throw new Error('WebGL 2 blocked')
          return null
        },
      })
    }, failure)
    await page.goto('/')
    await expect(page.getByRole('alert')).toContainText('WebGL 2')
    await expect(page.locator('canvas')).toHaveCount(0)
  })
}
