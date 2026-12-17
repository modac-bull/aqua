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

  // 중앙을 가로·세로로 훑어 유리의 네 변, 수면 반사선, 받침대 아래의 어두운 발을 찾는다.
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
      const foot = column.findIndex((g, y) => y > height / 2 && g < 18)
      const bottom = height - 1 - column.reverse().findIndex(g => g > 115)

      // 바닥에서 약 5cm 위, 입자 하나에 좌우되지 않도록 작은 영역의 평균을 비교한다.
      const span = right - left
      const ground = (fraction: number) => {
        const patch = ctx.getImageData(left + span * fraction - 3, bottom - span * 0.08 - 3, 7, 7)
        return green(patch).reduce((sum, g) => sum + g, 0) / 49
      }

      // 60cm 폭에 대한 3cm 여백의 비율을 확인하고 유리 두께와 픽셀 반올림을 허용한다.
      return {
        sides: left > width * 0.05 && right < width * 0.95 && right - left > width / 2,
        centered: Math.abs(left + right + 1 - width) <= 3 && Math.abs(rim + bottom + 1 - height) <= 4,
        stand: rim > height * 0.05 && foot > bottom && foot < height * 0.95,
        gap: Math.abs(surface - rim - (right - left) * 3 / 60) < 3,
        sandPath: ground(0.5) > Math.max(ground(0.2), ground(0.8)) + 50,
      }
    }, png.toString('base64'))
  }).toEqual({ sides: true, centered: true, stand: true, gap: true, sandPath: true })
}

test('창 비율과 드래그에 관계없이 수조와 소일 사이 모래길이 정면에 보인다', async ({ page }, info) => {
  await page.goto('/')
  const canvas = page.locator('canvas')
  for (const [width, height] of [[1280, 720], [960, 720], [480, 800]]) {
    await test.step(`${width}×${height}`, async () => {
      await page.setViewportSize({ width, height })
      await checkScene(canvas, width, height)
      await expect(page.locator('output')).toHaveCount(0)
      const before = await canvas.screenshot({ path: info.outputPath(`p005-${width}x${height}.png`) })

      await page.mouse.move(width * 0.35, height * 0.42)
      await page.mouse.down()
      await page.mouse.move(width * 0.65, height * 0.58, { steps: 10 })
      const during = await canvas.screenshot()
      await page.mouse.up()
      expect(during.equals(before), '드래그 중 정면 고정').toBe(true)
      expect((await canvas.screenshot()).equals(before), '드래그 종료 후 정면 고정').toBe(true)
    })
  }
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
