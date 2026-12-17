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

  // 화면 중앙을 가로·세로로 훑어 전면 유리의 양 끝과 수면 반사선을 찾는다.
  await expect.poll(async () => {
    const png = await canvas.screenshot()
    return canvas.evaluate(async (_, data) => {
      const image = new Image()
      image.src = 'data:image/png;base64,' + data
      await image.decode()
      const { width, height } = image
      const ctx = new OffscreenCanvas(width, height).getContext('2d')!
      ctx.drawImage(image, 0, 0)
      const green = (line: ImageData) => line.data.filter((_, i) => i % 4 === 1)
      const row = green(ctx.getImageData(0, height / 2, width, 1))
      const column = green(ctx.getImageData(width / 2, 0, 1, height))
      const left = row.findIndex(g => g > 145)
      const right = width - 1 - row.reverse().findIndex(g => g > 145)
      const rim = column.findIndex(g => g > 115)
      const surface = column.findIndex((g, y) => y > rim + 4 && g > 155)

      // 60cm 폭에 대한 3cm 여백의 비율을 확인하고 유리 두께와 픽셀 반올림을 허용한다.
      return {
        left: left > 0 && left < width / 4,
        right: right > width * 3 / 4 && right < width - 1,
        gap: rim > 0 && Math.abs(surface - rim - (right - left) * 3 / 60) < 3,
      }
    }, png.toString('base64'))
  }).toEqual({ left: true, right: true, gap: true })
}

test('정면과 세로 리사이즈 후 유리 양쪽 모서리와 상단 아래 수면이 보인다', async ({ page }, info) => {
  await page.goto('/')
  const canvas = page.locator('canvas')
  await checkScene(canvas, 1280, 720)
  await expect(page.locator('output')).toHaveCount(0)
  await canvas.screenshot({ path: info.outputPath('p003.png') })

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
