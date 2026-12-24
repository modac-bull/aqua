import { expect, test, type Locator, type Page } from '@playwright/test'
import type { Camera, InstancedMesh, Mesh, Scene } from 'three'
import type { AquariumSession } from '../../src/application/session'
import type { TerrainPatch } from '../../src/domain/tank/terrainBrush'
import { measurePerformance } from './performance'

declare global {
  interface Window {
    observedScene?: Scene
    testSession: AquariumSession
    terrainPatches: TerrainPatch[]
    waterTimeMs: number
    pendingFrames: Set<number>
  }
}

test.beforeEach(async ({ page, baseURL }) => {
  // 테스트 브라우저에서만 Three.js의 장면 관찰 이벤트를 구독한다.
  await page.addInitScript(() => {
    const tools = new EventTarget()
    tools.addEventListener('observe', event => {
      const object = (event as CustomEvent).detail
      if (object.isScene) window.observedScene = object
    })
    Object.assign(window, { __THREE_DEVTOOLS__: tools })
  })
  await page.route('**/*', route => new URL(route.request().url()).origin === baseURL
    ? route.continue()
    : route.abort())
})

test.afterEach(async ({ page, baseURL }, info) => {
  expect(await page.pageErrors()).toEqual([])
  const errors = (await page.consoleMessages()).filter(message => message.type() === 'error')
  const missing = info.tags.includes('@missing-wood') ? 'wood-a' : info.tags.includes('@missing-fish') ? 'neon-tetra' : null
  if (missing) {
    expect(errors).toHaveLength(1)
    expect(errors[0].location().url).toBe(baseURL + '/assets/models/' + missing + '.glb')
    expect(errors[0].text()).toContain('404')
  } else {
    expect(errors.map(message => message.text())).toEqual([])
  }
})

async function readPlacements(page: Page) {
  return page.evaluate(() => {
    const root = window.observedScene?.getObjectByName('scenery')
    const items: { id: string, parent: string, model: string, matrix: number[] }[] = []
    root?.traverse(model => {
      if (model.type !== 'Group' || !model.name.endsWith('-a')) return
      const node = model.parent!
      items.push({ id: node.name, parent: node.parent!.name, model: model.name, matrix: node.matrixWorld.toArray() })
    })
    return items
  })
}

async function waitForModels(page: Page) {
  // 임시 형상이 먼저 도착하더라도 나머지 배치까지 모두 연결된 프레임을 기다린다.
  await page.waitForFunction(() => {
    let count = 0
    window.observedScene?.getObjectByName('scenery')?.traverse(model => {
      if (model.type === 'Group' && model.name.endsWith('-a')) count++
    })
    return count === 93
  })
}

async function waitForFish(page: Page, name = 'neon-tetra') {
  await page.waitForFunction(id => window.observedScene?.getObjectByName(id)?.children.length === 2, name)
}

function readRenderCounts(page: Page) {
  return page.evaluate(() => new Promise<number[]>(resolve => {
    const scene = window.observedScene!
    const previous = scene.onAfterRender
    scene.onAfterRender = function (...args) {
      scene.onAfterRender = previous
      previous.apply(this, args)
      const { render, memory } = args[0].info
      resolve([render.calls, render.triangles, memory.textures, memory.geometries])
    }
  }))
}

if (process.env.AQUA_PERF) {
  test.use({ channel: 'chrome' })
  test('P-019 장시간 실측', async ({ page, browser }, info) => {
    await page.setViewportSize({ width: 1920, height: 1080 })
    expect(info.project.name).toBe('production')
    const minutes = Number(process.env.AQUA_PERF)
    expect([5, 60]).toContain(minutes)
    test.setTimeout((minutes + 3) * 60_000)
    await page.goto('/')
    await waitForModels(page)
    await waitForFish(page)
    expect((await readPlacements(page)).filter(item => item.model.startsWith('fallback:'))).toEqual([])
    await expect(page.locator('select')).toHaveValue('Balanced')
    await expect(page.locator('canvas')).toHaveJSProperty('width', 1920)
    await expect(page.locator('canvas')).toHaveJSProperty('height', 1080)
    await measurePerformance(page, browser.version(), minutes, info.outputPath('renders.jsonl'))
  })
}

async function freezeWater(page: Page) {
  // 브라우저는 계속 그리되 비교할 장면의 애니메이션 시각만 고정한다.
  await page.addInitScript(() => {
    const request = window.requestAnimationFrame.bind(window)
    window.waterTimeMs = 0
    window.requestAnimationFrame = callback => request(() => callback(window.waterTimeMs))
  })
}

async function advanceWater(page: Page) {
  await page.evaluate(async () => {
    for (let i = 0; i < 6; i++) {
      window.waterTimeMs += 100
      await new Promise(requestAnimationFrame)
    }
  })
}

function captureTank(canvas: Locator, path?: string) {
  // 자동으로 사라지는 도구가 장면의 픽셀 차이로 집계되지 않게 한다.
  return canvas.screenshot({ path, style: '.view-controls, #toggle { display: none !important }' })
}

async function checkScene(canvas: Locator, width: number, height: number) {
  await expect(canvas).toHaveJSProperty('width', width)
  await expect(canvas).toHaveJSProperty('height', height)
  await expect(canvas).toHaveCSS('width', `${width}px`)
  await expect(canvas).toHaveCSS('height', `${height}px`)

  // 중앙을 가로·세로로 훑어 유리의 네 변, 수면 반사선, 받침대 아래의 어두운 발을 찾는다.
  await expect.poll(async () => {
    const png = await captureTank(canvas)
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
      // 회녹색 배경과 구분되는 잎이 양쪽 후경에 실제로 그려졌는지 확인한다.
      const leaves = (fraction: number) => {
        const size = Math.round(span * 0.1)
        const { data } = ctx.getImageData(left + span * fraction - size / 2, bottom - span * 0.42, size, size)
        let count = 0
        for (let i = 0; i < data.length; i += 4) {
          if (data[i + 1] > data[i] + 10 && data[i + 1] > data[i + 2] + 15) count++
        }
        return count > size * size * 0.2
      }

      // 60cm 폭에 대한 3cm 여백의 비율을 확인하고 유리 두께와 픽셀 반올림을 허용한다.
      return {
        sides: left > width * 0.05 && right < width * 0.95 && right - left > width / 2,
        centered: Math.abs(left + right + 1 - width) <= 3 && Math.abs(rim + bottom + 1 - height) <= 4,
        stand: rim > height * 0.05 && foot > bottom && foot < height * 0.95,
        gap: Math.abs(surface - rim - (right - left) * 3 / 60) < 3,
        sandPath: ground(0.5) > Math.max(ground(0.2), ground(0.8)) + 50,
        plants: leaves(0.2) && leaves(0.8),
      }
    }, png.toString('base64'))
  }).toEqual({ sides: true, centered: true, stand: true, gap: true, sandPath: true, plants: true })
}

test('창 비율과 드래그에 관계없이 수조와 소일 사이 모래길이 정면에 보인다', async ({ page }, info) => {
  await freezeWater(page)
  await page.goto('/')
  await waitForModels(page)
  await waitForFish(page)
  const canvas = page.locator('canvas')
  for (const [width, height] of [[1280, 720], [960, 720], [480, 800]]) {
    await test.step(`${width}×${height}`, async () => {
      await page.setViewportSize({ width, height })
      await checkScene(canvas, width, height)
      await expect(page.locator('output')).toHaveCount(0)
      const before = await captureTank(canvas, info.outputPath(`p013-${width}x${height}.png`))

      await page.mouse.move(width * 0.35, height * 0.42)
      await page.mouse.down()
      await page.mouse.move(width * 0.65, height * 0.58, { steps: 10 })
      const during = await captureTank(canvas)
      await page.mouse.up()
      expect(during.equals(before), '드래그 중 정면 고정').toBe(true)
      expect((await captureTank(canvas)).equals(before), '드래그 종료 후 정면 고정').toBe(true)
    })
  }
})

test('편집 중에만 카메라를 조작하고 취소하면 정면 구도와 시간 정책이 돌아온다', async ({ page }, info) => {
  const dev = info.project.name === 'dev'
  await page.setViewportSize({ width: 640, height: 360 })
  await page.goto(dev ? '/tests/e2e/scene.html' : '/')
  await waitForModels(page)
  await waitForFish(page)
  const view = () => page.evaluate(async () => {
    const scene = window.observedScene!
    const camera = await new Promise<Camera>(resolve => {
      const previous = scene.onAfterRender
      scene.onAfterRender = function (...args) {
        scene.onAfterRender = previous
        previous.apply(this, args)
        resolve(args[2])
      }
    })
    const body = scene.getObjectByName('body') as InstancedMesh
    return {
      camera: { world: camera.matrixWorld.toArray(), projection: camera.projectionMatrix.toArray() },
      fish: Array.from(body.instanceMatrix.array),
      school: body.uuid,
    }
  })
  async function drag(button: 'left' | 'right') {
    // 오브젝트를 건드리지 않는 빈 배경에서 카메라를 조작한다.
    await page.mouse.move(55, 160)
    await page.mouse.down({ button })
    await page.mouse.move(95, 185, { steps: 3 })
    await page.mouse.up({ button })
  }
  const front = await view()
  const policies = dev ? [{ paused: true, speed: 5 }, { paused: false, speed: 60 }] as const
    : [{ paused: false, speed: 1 }] as const
  for (const policy of policies) {
    if (dev) await page.evaluate(value => window.testSession.setTimePolicy(value), policy)
    await page.mouse.move(270, 150)
    await page.getByRole('button', { name: '편집', exact: true }).click()
    await expect(page.getByRole('img', { name: '60cm 수조 편집' })).toBeVisible()
    if (dev) {
      expect(await page.evaluate(() => window.testSession.timePolicy)).toEqual({ ...policy, paused: true })
    }
    const fixed = await view()
    expect(fixed.camera).not.toEqual(front.camera)
    await drag('left')
    const orbit = await view()
    expect(orbit.camera.world.slice(0, 12)).not.toEqual(fixed.camera.world.slice(0, 12))
    await page.mouse.wheel(0, -240)
    await expect.poll(async () => (await view()).camera.world[14]).toBeLessThan(orbit.camera.world[14])
    const zoom = await view()
    await drag('right')
    const pan = await view()
    expect(pan.camera.world.slice(12)).not.toEqual(zoom.camera.world.slice(12))
    expect(pan.fish).toEqual(fixed.fish)
    await page.getByRole('button', { name: '편집 취소' }).click()
    await expect(page.getByRole('img', { name: /수조 정면/ })).toBeVisible()
    if (dev) expect(await page.evaluate(() => window.testSession.timePolicy)).toEqual(policy)
    await expect.poll(async () => (await view()).camera).toEqual(front.camera)
    await drag('left')
    const resumed = await view()
    expect(resumed.camera).toEqual(front.camera)
    expect(resumed.school).toBe(front.school)
    expect(resumed.fish).not.toEqual(fixed.fish)
  }
})

test('유목 드래그와 변환은 수초를 동반하고 복제·삭제 후 취소하면 원래 배치로 돌아온다', async ({ page }) => {
  await freezeWater(page)
  await page.setViewportSize({ width: 1000, height: 600 })
  await page.goto('/')
  await waitForModels(page)
  await waitForFish(page)
  await advanceWater(page)
  const original = await readPlacements(page)
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  await page.mouse.move(50, 120)
  await button('편집').click()
  await advanceWater(page)
  const selected = page.getByRole('combobox', { name: '배치 선택' })
  // 대각선 초기 구도에서 드러난 유목의 가지를 집는다.
  const drag = async () => {
    await page.mouse.move(587, 307)
    await page.mouse.down()
    await page.mouse.move(546, 308, { steps: 4 })
    await advanceWater(page)
  }
  const moved = async () => {
    const items = await readPlacements(page)
    return items.filter(item => !original.some(old => old.id === item.id &&
      old.matrix.every((v, i) => v === item.matrix[i]))).map(item => item.id).sort()
  }
  const family = ['leaf1', 'leaf2', 'leaf3', 'wood1']
  await drag()
  await expect(selected).toHaveValue('wood1')
  expect(await moved()).toEqual(family)
  await page.keyboard.press('Escape')
  await page.mouse.up()
  await advanceWater(page)
  expect(await moved()).toEqual([])
  await drag()
  await page.mouse.up()
  const pose = () => page.evaluate(() => {
    const wood = window.observedScene!.getObjectByName('wood1')!
    return { x: wood.position.x, y: wood.position.y, yaw: wood.rotation.y, scale: wood.scale.toArray() }
  })
  const dropped = await pose()
  expect(dropped.x).toBeLessThan(original.find(item => item.id === 'wood1')!.matrix[12])
  await button('오른쪽 회전').click()
  await button('배율 증가').click()
  await advanceWater(page)
  const changed = await pose()
  expect(changed.yaw - dropped.yaw).toBeCloseTo(Math.PI / 12)
  expect(changed.scale).toEqual([1.1, 1.1, 1.1])
  expect(await moved()).toEqual(family)
  await button('복제').click()
  await advanceWater(page)
  const id = await selected.inputValue()
  const copies = await readPlacements(page)
  expect(copies).toHaveLength(97)
  expect(new Set(copies.map(item => item.id)).size).toBe(97)
  expect(original.some(item => item.id === id)).toBe(false)
  expect(copies.filter(item => item.parent === id)).toHaveLength(3)
  await button('삭제').click()
  await expect(page.getByRole('alert')).toContainText('활착 수초 6')
  await button('돌아가기').click()
  expect(await readPlacements(page)).toHaveLength(97)
  await button('삭제').click()
  await button('함께 삭제').click()
  await advanceWater(page)
  expect(await moved()).toEqual(family)
  await button('편집 취소').click()
  await advanceWater(page)
  expect(await readPlacements(page)).toEqual(original)
})

test('편집 이력은 500회 이동과 동반 삭제를 각각 한 번에 복원하고 적용한 배치를 유지한다', async ({ page }, info) => {
  test.setTimeout(60_000)
  await freezeWater(page)
  await page.setViewportSize({ width: 1000, height: 600 })
  await page.goto(info.project.name === 'dev' ? '/tests/e2e/scene.html' : '/')
  await waitForModels(page)
  await waitForFish(page)
  await advanceWater(page)
  const original = await readPlacements(page)
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const undo = button('실행 취소')
  const redo = button('다시 실행')
  const selected = page.getByRole('combobox', { name: '배치 선택' })
  await page.mouse.move(50, 120)
  await button('편집').click()
  await advanceWater(page)
  await page.mouse.move(587, 307)
  await page.mouse.down()
  await page.locator('canvas').evaluate(canvas => {
    let count = 0
    canvas.addEventListener('pointermove', () => { canvas.dataset.moves = String(++count) })
  })
  await page.mouse.move(546, 288, { steps: 500 })
  await expect(page.locator('canvas')).toHaveAttribute('data-moves', '500')
  await expect(undo).toBeDisabled()
  await page.mouse.up()
  await advanceWater(page)
  const moved = await readPlacements(page)
  expect(moved.filter((item, i) => item.matrix.some((v, n) => v !== original[i].matrix[n]))
    .map(item => item.id).sort()).toEqual(['leaf1', 'leaf2', 'leaf3', 'wood1'])
  await undo.click()
  await advanceWater(page)
  expect(await readPlacements(page)).toEqual(original)
  await expect(undo).toBeDisabled()
  await redo.click()
  await advanceWater(page)
  expect(await readPlacements(page)).toEqual(moved)
  await expect(selected).toHaveValue('wood1')
  const order = () => selected.locator('option').evaluateAll(options => options.map(option => option.getAttribute('value')))
  const ids = await order()
  await button('삭제').click()
  await button('함께 삭제').click()
  await advanceWater(page)
  expect(await readPlacements(page)).toHaveLength(89)
  await undo.click()
  await advanceWater(page)
  expect(await order()).toEqual(ids)
  await expect(selected).toHaveValue('wood1')
  await expect(page.getByRole('complementary', { name: '오브젝트 속성' })).toContainText('수초 3포기 부착')
  expect(await readPlacements(page)).toEqual(moved)
  await expect(button('적용')).toBeEnabled()
  await button('적용').click()
  await advanceWater(page)
  await expect(page.getByRole('img', { name: /수조 정면/ })).toBeVisible()
  await expect(undo).toHaveCount(0)
  expect(await readPlacements(page)).toEqual(moved)
  await button('편집').click()
  await expect(undo).toBeDisabled()
  await expect(redo).toBeDisabled()
  await selected.selectOption('wood1')
  await button('왼쪽 회전').click()
  await button('편집 취소').click()
  await advanceWater(page)
  expect(await readPlacements(page)).toEqual(moved)
})

test('활착 수초는 돌 표면에 놓을 때만 부모를 바꾸고 새 부모의 변환을 따른다', async ({ page }, info) => {
  const dev = info.project.name === 'dev'
  await freezeWater(page)
  await page.setViewportSize({ width: 1000, height: 600 })
  await page.goto(dev ? '/tests/e2e/scene.html' : '/')
  await waitForModels(page)
  await page.mouse.move(50, 120)
  await page.getByRole('button', { name: '편집', exact: true }).click()
  await advanceWater(page)
  const plant = async () => (await readPlacements(page)).find(item => item.id === 'leaf1')!
  const initial = await plant()
  const draftParent = () => page.evaluate(() => window.testSession.placements.find(item => item.id === 'leaf1')!.parentId)
  const drag = async () => {
    // 유목 중앙의 활착 수초에서 왼쪽 큰 돌의 노출된 면까지 이동한다.
    await page.mouse.move(569, 343)
    await page.mouse.down()
    await page.mouse.move(383, 331, { steps: 4 })
    await advanceWater(page)
  }
  await drag()
  expect((await plant()).parent).toBe('rock1')
  if (dev) expect(await draftParent()).toBe('wood1')
  // 마지막 이동 이벤트가 빠져도 실제로 놓은 위치에 표면이 없으면 복원한다.
  await page.evaluate(() => {
    window.addEventListener('pointermove', event => event.stopPropagation(), { capture: true, once: true })
  })
  await page.mouse.move(80, 250)
  await page.mouse.up()
  await advanceWater(page)
  expect(await plant()).toEqual(initial)
  await drag()
  await page.mouse.up()
  await advanceWater(page)
  const attached = await plant()
  expect(attached.parent).toBe('rock1')
  if (dev) expect(await draftParent()).toBe('rock1')
  await page.getByRole('combobox', { name: '배치 선택' }).selectOption('rock1')
  await page.getByRole('button', { name: '왼쪽 회전' }).click()
  await advanceWater(page)
  expect((await plant()).matrix).not.toEqual(attached.matrix)
  await page.getByRole('button', { name: '편집 취소' }).click()
  await advanceWater(page)
  expect(await plant()).toEqual(initial)
})

test('지형 브러시는 한 획에 한 번만 지형과 뿌리를 바꾸며 취소하면 지면이 돌아온다', async ({ page }, info) => {
  const dev = info.project.name === 'dev'
  await freezeWater(page)
  await page.setViewportSize({ width: 1000, height: 600 })
  await page.goto(dev ? '/tests/e2e/scene.html' : '/')
  await waitForModels(page)
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const read = () => page.evaluate(() => {
    const scene = window.observedScene!
    const plant = scene.getObjectByName('front-left-5')!
    const floor = (scene.getObjectByName('terrain') as Mesh).geometry
    const positions = floor.getAttribute('position')
    const colors = floor.getAttribute('color')
    let height = 0
    let tint = 0
    for (let i = 0; i < positions.count; i++) {
      height += positions.getY(i)
      tint += colors.getX(i)
    }
    return { geometry: floor.uuid, height, tint, root: plant.position.y }
  })
  if (dev) await page.evaluate(() => {
    const { paintTerrain } = window.testSession
    window.terrainPatches = []
    Object.assign(window.testSession, {
      paintTerrain(patch: TerrainPatch) {
        window.terrainPatches.push(patch)
        return paintTerrain(patch)
      },
    })
  })
  await page.mouse.move(50, 120)
  await button('편집').click()
  await button('지형 브러시').click()
  await advanceWater(page)
  const original = await read()
  // 전경 수초 뿌리에서 모래길 쪽으로 한 획을 그린다.
  const drag = async () => {
    await page.mouse.move(344, 423)
    await page.mouse.down()
    await page.mouse.move(433, 439, { steps: 4 })
    await advanceWater(page)
  }
  await drag()
  const preview = await read()
  expect(preview.geometry).toBe(original.geometry)
  expect(preview.height).toBeGreaterThan(original.height)
  expect(preview.root).toBeGreaterThan(original.root)
  await page.keyboard.press('Escape')
  await page.mouse.up()
  await advanceWater(page)
  expect(await read()).toEqual(original)
  await drag()
  if (dev) expect(await page.evaluate(() => window.terrainPatches.length)).toBe(0)
  await page.mouse.up()
  await advanceWater(page)
  expect(await read()).toEqual(preview)
  await button('자갈').click()
  await drag()
  await page.mouse.up()
  await advanceWater(page)
  const gravel = await read()
  expect(gravel.geometry).toBe(original.geometry)
  expect(gravel.tint).not.toBe(preview.tint)
  expect(gravel.height).toBe(preview.height)
  expect(gravel.root).toBe(preview.root)
  if (dev) {
    const result = await page.evaluate(() => {
      const { terrain, placements } = window.testSession
      const [x, y, z] = placements.find(item => item.id === 'front-left-5')!.pose.positionM
      return {
        root: y, surface: terrain.heightAt(x, z),
        patches: window.terrainPatches.map(({ cells }) => ({
          size: cells.length, unique: new Set(cells.map(c => c.index)).size,
        })),
      }
    })
    expect(result.root).toBe(preview.root)
    expect(result.surface).toBe(preview.root)
    expect(result.patches).toHaveLength(2)
    for (const { size, unique } of result.patches) {
      expect(size).toBeGreaterThan(0)
      expect(size).toBe(unique)
    }
  }
  await button('실행 취소').click()
  await advanceWater(page)
  expect(await read()).toEqual(preview)
  await button('실행 취소').click()
  await advanceWater(page)
  expect(await read()).toEqual(original)
  await expect(button('실행 취소')).toBeDisabled()
  await button('다시 실행').click()
  await button('다시 실행').click()
  await advanceWater(page)
  expect(await read()).toEqual(gravel)
  await button('편집 취소').click()
  await advanceWater(page)
  expect(await read()).toEqual(original)
})

test('배치 검사에서 유목이 벗어난 면을 안내하고 선택과 초안을 유지한 채 수정하거나 취소한다', async ({ page }, info) => {
  const dev = info.project.name === 'dev'
  await freezeWater(page)
  await page.setViewportSize({ width: 1000, height: 600 })
  await page.goto(dev ? '/tests/e2e/scene.html' : '/')
  await waitForModels(page)
  await advanceWater(page)
  const original = await readPlacements(page)
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const selected = page.getByRole('combobox', { name: '배치 선택' })
  const warning = page.getByRole('status', { name: '배치 검사' })
  const panel = page.getByRole('complementary', { name: '오브젝트 속성' })
  const saved = () => page.evaluate(() => window.testSession.snapshot())
  const before = dev && await saved()
  await page.mouse.move(50, 120)
  await button('편집').click()
  await selected.selectOption('wood1')
  await page.setViewportSize({ width: 375, height: 667 })
  await button('오른쪽 회전').click()
  await expect(warning).toHaveCount(0)
  const toolsBefore = [await selected.boundingBox(), await panel.boundingBox()]
  await button('오른쪽 회전').click()
  await expect(warning).toContainText('유목 1')
  await expect(warning).toContainText('앞 유리')
  await expect(button('적용')).toBeDisabled()
  expect([await selected.boundingBox(), await panel.boundingBox()]).toEqual(toolsBefore)
  await expect(selected).toHaveValue('wood1')
  await advanceWater(page)
  expect(await page.evaluate(() => window.observedScene!.getObjectByName('wood1')!.rotation.y))
    .toBeCloseTo(0.06 + Math.PI / 6)
  if (dev) expect(await saved()).toEqual(before)
  await button('실행 취소').click()
  await expect(warning).toHaveCount(0)
  await expect(button('적용')).toBeEnabled()
  await page.setViewportSize({ width: 1000, height: 600 })
  await button('오른쪽 회전').click()
  await expect(warning).toBeVisible()
  await expect(button('다시 실행')).toBeDisabled()
  await button('편집 취소').click()
  await advanceWater(page)
  await expect(warning).toHaveCount(0)
  expect(await readPlacements(page)).toEqual(original)
  if (dev) expect(await saved()).toEqual(before)
})

test('수초 84포기가 재질 3개를 공유하며 뿌리 위치를 유지한 채 흔들린다', async ({ page }, info) => {
  await freezeWater(page)
  const canvas = page.locator('canvas')
  const isolated = '/?fish=off&ripples=off&caustics=off&bubbles=off'
  const dev = info.project.name === 'dev'
  const read = () => page.evaluate(() => {
    const materials = new Set()
    let plants = 0
    let moving = 0
    window.observedScene!.getObjectByName('scenery')!.traverse(node => {
      if (!(node as Mesh).isMesh) return
      const mesh = node as Mesh
      if (mesh.geometry.hasAttribute('plantBend')) moving++
      if (!['carpet-a', 'stem-a', 'anubias-a'].includes(mesh.parent!.name)) return
      materials.add(mesh.material)
      plants++
    })
    return { plants, moving, materials: materials.size }
  })
  if (dev) {
    await page.goto(isolated + '&sway=off')
    await waitForModels(page)
    expect(await read()).toEqual({ plants: 84, moving: 0, materials: 3 })
    const still = await captureTank(canvas, info.outputPath('p013-off.png'))
    await advanceWater(page)
    expect((await captureTank(canvas)).equals(still)).toBe(true)
  }
  await page.goto(dev ? isolated : '/?sway=off')
  await waitForModels(page)
  const initial = await readPlacements(page)
  const before = await captureTank(canvas, info.outputPath('p013-start.png'))
  await advanceWater(page)
  const after = await captureTank(canvas, info.outputPath('p013-sway.png'))
  expect(after.equals(before)).toBe(false)
  expect(await readPlacements(page)).toEqual(initial)
  expect(await read()).toEqual({ plants: 84, moving: 84, materials: 3 })
})

test('수초 84포기의 성장 형태가 달라져도 식재점과 돌·유목 부착점은 고정된다', async ({ page }, info) => {
  await freezeWater(page)
  await page.setViewportSize({ width: 1000, height: 600 })
  const dev = info.project.name === 'dev'
  let initial: Awaited<ReturnType<typeof readPlacements>> | undefined
  let previous: Buffer | undefined
  for (const growth of dev ? [0, 0.5, 1] : [0.5]) {
    await page.goto(dev ? `/tests/e2e/scene.html?growth=${growth}` : '/')
    await waitForModels(page)
    await waitForFish(page)
    await advanceWater(page)
    const placements = await readPlacements(page)
    initial ??= placements
    expect(placements).toEqual(initial)
    const plants = await page.evaluate(() => {
      const weights: number[][] = []
      const geometries = new Set()
      window.observedScene!.getObjectByName('scenery')!.traverse(node => {
        const mesh = node as Mesh
        if (!mesh.morphTargetInfluences) return
        weights.push(mesh.morphTargetInfluences)
        geometries.add(mesh.geometry)
      })
      return { weights, count: geometries.size }
    })
    expect(plants.count).toBe(3)
    const expected = growth === 0 ? [1, 0] : growth === 1 ? [0, 1] : [0, 0]
    expect(plants.weights).toEqual(Array(84).fill(expected))
    const frame = await captureTank(page.locator('canvas'), info.outputPath(`growth-${growth}.png`))
    if (previous) expect(frame.equals(previous)).toBe(false)
    previous = frame
  }
})

test('열 마리의 몸통과 지느러미가 함께 움직이고 개발 모드에서만 유영을 끈다', async ({ page }, info) => {
  await freezeWater(page)
  const canvas = page.locator('canvas')
  const dev = info.project.name === 'dev'
  if (dev) {
    await page.goto('/?fish=off')
    await waitForModels(page)
    expect(await page.evaluate(() => !!window.observedScene!.getObjectByName('fish'))).toBe(false)
    await captureTank(canvas, info.outputPath('p013-fish-off.png'))
  }
  await page.goto(dev ? '/?ripples=off&caustics=off&bubbles=off&sway=off' : '/?fish=off')
  await waitForModels(page)
  await waitForFish(page)
  const read = () => page.evaluate(() => {
    const group = window.observedScene!.getObjectByName('neon-tetra')!
    const body = group.getObjectByName('body') as InstancedMesh
    const fins = group.getObjectByName('fins') as InstancedMesh
    const wave = body.geometry.getAttribute('swim')
    const linked = wave === fins.geometry.getAttribute('swim') &&
      body.instanceMatrix.array.every((v, i) => v === fins.instanceMatrix.array[i])
    return {
      linked, count: body.count, phases: Array.from({ length: body.count }, (_, i) => wave.getX(i)),
      matrices: Array.from(body.instanceMatrix.array),
    }
  })
  const initial = await read()
  const before = await captureTank(canvas)
  await advanceWater(page)
  const after = await captureTank(canvas)
  const moved = await read()
  expect(initial.linked && moved.linked).toBe(true)
  expect(moved.count).toBe(10)
  expect(new Set(moved.phases).size).toBe(10)
  expect(moved.phases).not.toEqual(initial.phases)
  expect(moved.matrices).not.toEqual(initial.matrices)
  for (let i = 0; i < moved.count; i++) {
    const offset = 16 * i + 12
    const position = moved.matrices.slice(offset, offset + 3)
    expect(position.every(Number.isFinite)).toBe(true)
    expect(position).not.toEqual(initial.matrices.slice(offset, offset + 3))
  }
  expect(after.equals(before)).toBe(false)
})

test('네온테트라 GLB 누락 시 임시 몸통과 꼬리를 사용하고 기존 수조를 유지한다', { tag: '@missing-fish' }, async ({ page }) => {
  await freezeWater(page)
  await page.route('**/neon-tetra.glb', route => route.fulfill({ status: 404 }))
  await page.goto('/')
  await waitForModels(page)
  await waitForFish(page, 'fallback:neon-tetra')
  expect(await page.evaluate(() => !!window.observedScene!.getObjectByName('neon-tetra'))).toBe(false)
  await checkScene(page.locator('canvas'), 1280, 720)
})

test('잔물결과 카스틱은 개발 설정에 따라 각 영역에서만 부드럽게 움직인다', async ({ page }, info) => {
  await freezeWater(page)
  const off = '?ripples=off&caustics=off'
  const cases = info.project.name === 'dev' ? [
    { name: 'off', query: off, surface: false, floor: false },
    { name: 'ripples', query: '?caustics=off', surface: true, floor: false },
    { name: 'caustics', query: '?ripples=off', surface: false, floor: true },
    { name: 'both', query: '', surface: true, floor: true },
  ] : [{ name: 'both', query: off, surface: true, floor: true }]

  for (const { name, query, surface, floor } of cases) {
    await test.step(name, async () => {
      const params = new URLSearchParams(query)
      params.set('bubbles', 'off')
      params.set('attenuation', 'off')
      params.set('fish', 'off')
      params.set('sway', 'off')
      await page.goto('/?' + params)
      await waitForModels(page)
      const canvas = page.locator('canvas')
      const before = await captureTank(canvas, info.outputPath(`p008-${name}.png`))
      await advanceWater(page)
      const after = await captureTank(canvas)
      const changes = await page.evaluate(async frames => {
        const images = await Promise.all(frames.map(async data => {
          const image = new Image()
          image.src = 'data:image/png;base64,' + data
          await image.decode()
          const ctx = new OffscreenCanvas(image.width, image.height).getContext('2d')!
          ctx.drawImage(image, 0, 0)
          return ctx
        }))
        function compare(y: number, height: number) {
          const [a, b] = images.map(ctx => ctx.getImageData(240, y, 800, height).data)
          let changed = 0
          let delta = 0
          for (let i = 1; i < a.length; i += 4) {
            if (a[i] !== b[i]) changed++
            delta += b[i] - a[i]
          }
          return { changed, meanShift: Math.abs(delta) / (800 * height) }
        }
        return [compare(143, 30), compare(425, 159)]
      }, [before.toString('base64'), after.toString('base64')])
      for (const [i, enabled] of [surface, floor].entries()) {
        if (enabled) expect(changes[i].changed).toBeGreaterThan(1000)
        else expect(changes[i].changed).toBe(0)
        expect(changes[i].meanShift).toBeLessThan(1)
      }
    })
  }
})

test('수중 감쇠와 기포를 따로 끄고 기포만 움직여도 버퍼를 재사용한다', async ({ page }, info) => {
  await freezeWater(page)
  const canvas = page.locator('canvas')
  const dev = info.project.name === 'dev'
  if (dev) {
    for (const [name, query] of [['attenuation', '?bubbles=off'], ['bubbles', '?attenuation=off'], ['dry', '?water=off']]) {
      await page.goto('/' + query + '&fish=off&sway=off')
      await waitForModels(page)
      const effects = await page.evaluate(() => {
        const scene = window.observedScene!
        return { attenuation: !!scene.fog, bubbles: !!scene.getObjectByName('bubbles') }
      })
      expect(effects).toEqual({ attenuation: name === 'attenuation', bubbles: name === 'bubbles' })
      if (name !== 'dry') await captureTank(canvas, info.outputPath(`p009-${name}.png`))
    }
  }
  await page.goto(dev ? '/?ripples=off&caustics=off&fish=off&sway=off' : '/?bubbles=off&attenuation=off')
  await waitForModels(page)
  const before = await captureTank(canvas)
  const buffer = await page.evaluateHandle(() => {
    const mesh = window.observedScene!.getObjectByName('bubbles') as InstancedMesh
    const array = mesh.instanceMatrix.array
    return { array, initial: array.slice() }
  })
  await advanceWater(page)
  expect((await captureTank(canvas)).equals(before)).toBe(false)
  const result = await page.evaluate(({ array, initial }) => {
    const scene = window.observedScene!
    const mesh = scene.getObjectByName('bubbles') as InstancedMesh
    const recycled = array.some((value, i) => i % 16 === 13 && value < initial[i])
    return { recycled, same: array === mesh.instanceMatrix.array, attenuation: !!scene.fog }
  }, buffer)
  expect(result).toEqual({ recycled: true, same: true, attenuation: true })
  await buffer.dispose()
})

test('반투명 시험체는 개발 화면에서만 물과 전면 유리 뒤에 보인다', async ({ page }, info) => {
  await freezeWater(page)
  const canvas = page.locator('canvas')
  if (info.project.name === 'production') {
    await page.goto('/?probe=light&glass=off&water=off')
    await waitForModels(page)
    expect(await page.evaluate(() => !!window.observedScene?.getObjectByName('transparency-probe'))).toBe(false)
    await checkScene(canvas, 1280, 720)
    return
  }

  for (const background of ['dark', 'light']) {
    await page.goto('/?probe=' + background)
    await waitForModels(page)
    const order = ['back-glass', 'surface', 'transparency-probe', 'water', 'front-glass']
    const frame = await page.evaluateHandle(names => {
      const scene = window.observedScene!
      const result = { order: [] as string[], z: NaN }
      scene.onBeforeRender = () => { result.order.length = 0 }
      for (const name of names) {
        const mesh = scene.getObjectByName(name)!
        mesh.onBeforeRender = () => {
          result.order.push(name)
          if (name === 'transparency-probe') result.z = mesh.position.z
        }
      }
      return result
    }, order)

    // 끝에서 한 번 더 눌러도 시험체와 유리 사이에 2mm가 남는다.
    for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowUp')
    const contrast: number[] = []
    for (const z of [-132, -66, 0, 66, 132]) {
      if (z !== -132) await page.keyboard.press('ArrowDown')
      await expect.poll(() => frame.jsonValue()).toEqual({ order, z: z / 1000 })
      const png = await captureTank(canvas, info.outputPath(`p007-${background}-${z}.png`))
      // 정면에서 지름 40~45px인 시험체가 수면 경계에 잘리지 않아야 한다.
      const { visible, bright, red } = await canvas.evaluate(async (_, data) => {
        const image = new Image()
        image.src = 'data:image/png;base64,' + data
        await image.decode()
        const ctx = new OffscreenCanvas(image.width, image.height).getContext('2d')!
        ctx.drawImage(image, 0, 0)
        const pixels = ctx.getImageData(image.width / 2 - 30, 140, 60, 80).data
        let count = 0
        let red = 0
        for (let i = 0; i < pixels.length; i += 4) {
          red = Math.max(red, pixels[i] - pixels[i + 1])
          if (pixels[i] > pixels[i + 1] + 20 && pixels[i] > pixels[i + 2] + 20) count++
        }
        return { visible: count, red, bright: ctx.getImageData(80, 120, 1, 1).data[1] > 140 }
      }, png.toString('base64'))
      expect(bright).toBe(background === 'light')
      expect(visible).toBeGreaterThan(1100)
      contrast.push(red)
    }
    expect(contrast[0]).toBeLessThan(contrast[2])
    expect(contrast[2]).toBeLessThan(contrast[4])
    const position = () => page.evaluate(() => window.observedScene!.getObjectByName('transparency-probe')!.position.toArray())
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Shift+ArrowLeft')
    expect(await position()).toEqual([0, 0.312, 0.132])
    for (let i = 0; i < 5; i++) await page.keyboard.press('ArrowLeft')
    expect(await position()).toEqual([-0.282, 0.312, 0.132])
    for (let i = 0; i < 9; i++) await page.keyboard.press('ArrowRight')
    expect(await position()).toEqual([0.282, 0.312, 0.132])
    await frame.dispose()
  }
})

async function remountAquarium(page: Page) {
  const released = await page.evaluateHandle(() => {
    const canvas = document.querySelector('canvas')!
    const scene = window.observedScene!
    const resources = new Set<{ addEventListener(type: 'dispose', listener: () => void): void }>()
    for (const name of ['scenery', 'neon-tetra']) {
      scene.getObjectByName(name)!.traverse(node => {
        const mesh = node as InstancedMesh
        if (!mesh.isMesh) return
        resources.add(mesh.geometry)
        for (const material of [mesh.material].flat()) resources.add(material)
        if (mesh.isInstancedMesh) resources.add(mesh)
      })
    }
    const counts = Array.from(resources, () => 0)
    Array.from(resources).forEach((item, i) => item.addEventListener('dispose', () => { counts[i]++ }))
    return { counts, context: canvas.getContext('webgl2')! }
  })
  const toggle = page.getByRole('button', { name: '수조 전환' })
  await toggle.click()
  await expect(page.locator('canvas')).toHaveCount(0)
  // 제거된 캔버스의 의도적인 컨텍스트 해제를 기다린다.
  await expect.poll(() => released.evaluate(state => state.context.isContextLost())).toBe(true)
  const counts = await released.evaluate(state => state.counts)
  expect(new Set(counts)).toEqual(new Set([1]))
  await released.dispose()
  await toggle.click()
}

test('새 세션의 수조 규격과 생물 수가 화면과 접근성 설명에 반영된다', async ({ page }, info) => {
  await page.goto('/')
  await waitForModels(page)
  await waitForFish(page)
  await expect(page.getByRole('img', { name: '네온테트라 10마리가 헤엄치는 60cm 수조 정면' })).toBeVisible()
  expect(await page.evaluate(() => (window.observedScene!.getObjectByName('body') as InstancedMesh).count)).toBe(10)
  expect((await readPlacements(page)).filter(item => item.model === 'anubias-a')).toHaveLength(5)

  if (info.project.name === 'dev') {
    const requests: string[] = []
    await page.route('**/*.glb', route => {
      requests.push(route.request().url())
      return route.continue()
    })
    await page.goto('/tests/e2e/scene.html?empty')
    await page.waitForFunction(() => !!window.observedScene?.getObjectByName('terrain'))
    await readRenderCounts(page)
    expect(requests).toEqual([])
    expect(await readPlacements(page)).toEqual([])
    expect(await page.evaluate(() => {
      const scene = window.observedScene!
      return { fish: !!scene.getObjectByName('fish'), surface: scene.getObjectByName('surface')!.position.y }
    })).toEqual({ fish: false, surface: 0.27 })
    await expect(page.getByRole('img', { name: '빈 30cm 수조 정면' })).toBeVisible()
    await captureTank(page.locator('canvas'), info.outputPath('e01-empty.png'))
    await page.setViewportSize({ width: 640, height: 360 })
    await page.mouse.move(120, 160)
    await page.getByRole('button', { name: '편집', exact: true }).click()
    await page.getByRole('button', { name: '지형 브러시', exact: true }).click()
    await readRenderCounts(page)
    const png = await captureTank(page.locator('canvas'))
    // 높이 0mm에서 바닥 유리가 모래를 뚫고 가로 줄무늬로 보이는지 검사한다.
    const stripes = await page.evaluate(async data => {
      const image = new Image()
      image.src = 'data:image/png;base64,' + data
      await image.decode()
      const ctx = new OffscreenCanvas(image.width, image.height).getContext('2d')!
      ctx.drawImage(image, 0, 0)
      const pixels = ctx.getImageData(285, 250, 70, 16).data
      let count = 0
      for (let i = 70 * 4; i < pixels.length; i += 4) if (Math.abs(pixels[i] - pixels[i - 70 * 4]) > 45) count++
      return count
    }, png.toString('base64'))
    expect(stripes).toBeLessThan(35)
    const slider = page.getByRole('slider', { name: '브러시 반경' })
    expect(await slider.evaluate(el => el.getBoundingClientRect().bottom <= el.closest('aside')!.getBoundingClientRect().bottom)).toBe(true)
    await page.mouse.click(305, 258)
    await expect.poll(() => page.evaluate(() => Math.max(...window.testSession.terrain.grid.heightMm))).toBe(10)

    const button = (name: string) => page.getByRole('button', { name, exact: true })
    await button('물고기').click()
    await button('추가').click()
    await waitForFish(page)
    await button('개체 삭제').click()
    await button('실행 취소').click()
    await button('적용').click()
    await expect(page.getByRole('img')).toHaveAccessibleName('네온테트라 1마리가 헤엄치는 30cm 수조 정면')
    await button('편집').click()
    await button('물고기').click()
    await page.getByRole('spinbutton', { name: '추가 수량' }).fill('127')
    await button('추가').click()
    await expect(button('추가')).toBeDisabled()
    const panel = page.getByRole('complementary', { name: '물고기 편집' })
    expect(await panel.evaluate(el => el.scrollHeight === el.clientHeight)).toBe(true)
    await button('실행 취소').click()
    await panel.getByRole('combobox', { name: '개체 선택' }).selectOption('f1')
    await button('개체 삭제').click()
    await button('적용').click()
    await expect(page.getByRole('img')).toHaveAccessibleName('빈 30cm 수조 정면')
    await page.waitForFunction(() => !window.observedScene?.getObjectByName('fish'))
    expect(requests).toHaveLength(1)
  }
})

test('세 어종을 섞어 추가하고 삭제·복원해도 어종별 모델과 수량이 일치한다', async ({ page }) => {
  await freezeWater(page)
  await page.setViewportSize({ width: 1000, height: 600 })
  await page.goto('/')
  await waitForFish(page)
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const counts = () => page.evaluate(() => ['neon-tetra', 'guppy', 'corydoras'].map(id => {
    const group = window.observedScene!.getObjectByName(id)
    return group ? group.children.map(part => (part as InstancedMesh).count) : null
  }))
  expect(await counts()).toEqual([[10, 10], null, null])
  await page.mouse.move(120, 160)
  await button('편집').click()
  await button('물고기').click()
  const species = page.getByRole('combobox', { name: '어종' })
  await species.selectOption('guppy')
  await page.getByRole('spinbutton', { name: '추가 수량' }).fill('2')
  await button('추가').click()
  await species.selectOption('corydoras')
  await button('추가').click()
  await species.selectOption('guppy')
  await button('추가').click()
  await advanceWater(page)
  await expect.poll(counts).toEqual([[10, 10], [3, 3], [1, 1]])
  await page.getByRole('combobox', { name: '개체 선택' }).selectOption('f13')
  await button('개체 삭제').click()
  await advanceWater(page)
  expect(await counts()).toEqual([[10, 10], [3, 3], [0, 0]])
  await button('실행 취소').click()
  await button('적용').click()
  await advanceWater(page)
  expect(await counts()).toEqual([[10, 10], [3, 3], [1, 1]])
  await expect(page.getByRole('img')).toHaveAccessibleName('네온테트라 10마리, 구피 3마리, 코리도라스 1마리가 헤엄치는 60cm 수조 정면')
})

test('물고기 삭제·실행 취소와 수량 추가가 다른 개체의 자세와 렌더 자원을 유지한다', async ({ page }) => {
  await freezeWater(page)
  await page.setViewportSize({ width: 1000, height: 600 })
  await page.goto('/')
  await waitForFish(page)
  await advanceWater(page)
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const poses = () => page.evaluate(() => {
    const body = window.observedScene!.getObjectByName('body') as InstancedMesh
    const fins = window.observedScene!.getObjectByName('fins') as InstancedMesh
    return {
      id: body.uuid, count: fins.count,
      matrices: Array.from(body.instanceMatrix.array.slice(0, body.count * 16)),
    }
  })
  await page.mouse.move(120, 160)
  await button('편집').click()
  await advanceWater(page)
  const before = await poses()
  await expect(button('물고기')).toBeVisible()
  await button('물고기').click()
  const panel = page.getByRole('complementary', { name: '물고기 편집' })
  const fish = panel.getByRole('combobox', { name: '개체 선택' })
  await fish.selectOption('f4')
  await expect(panel).toContainText('100%')
  await advanceWater(page)
  const point = await page.evaluate(async () => {
    const scene = window.observedScene!
    const marker = scene.getObjectByName('selected-fish')!
    const center = marker.position.clone()
    const camera = await new Promise<Camera>(resolve => {
      const previous = scene.onAfterRender
      scene.onAfterRender = function (...args) {
        scene.onAfterRender = previous
        previous.apply(this, args)
        resolve(args[2])
      }
      window.waterTimeMs += 100
    })
    const p = center.clone().project(camera)
    return { center: center.toArray(), x: (1 + p.x) * innerWidth / 2, y: (1 - p.y) * innerHeight / 2 }
  })
  expect(point.center.map(Math.fround)).toEqual(before.matrices.slice(60, 63))
  await fish.selectOption('f1')
  await page.mouse.click(point.x, point.y)
  await expect(fish).toHaveValue('f4')
  await button('개체 삭제').click()
  await advanceWater(page)
  const rest = before.matrices.slice()
  rest.splice(3 * 16, 16)
  expect(await poses()).toEqual({ ...before, count: 9, matrices: rest })
  await button('실행 취소').click()
  await advanceWater(page)
  await expect(fish).toHaveValue('f4')
  expect(await poses()).toEqual(before)
  const quantity = panel.getByRole('spinbutton', { name: '추가 수량' })
  await quantity.fill('119')
  await expect(button('추가')).toBeDisabled()
  await quantity.fill('3')
  await button('추가').click()
  await advanceWater(page)
  const added = await poses()
  expect(added.count).toBe(13)
  expect(added.id).toBe(before.id)
  expect(added.matrices.slice(0, 160)).toEqual(before.matrices)
  await button('실행 취소').click()
  await advanceWater(page)
  expect(await poses()).toEqual(before)
  await button('다시 실행').click()
  await button('적용').click()
  await expect(panel).toHaveCount(0)
  await expect(page.getByRole('img')).toHaveAccessibleName('네온테트라 13마리가 헤엄치는 60cm 수조 정면')
  await advanceWater(page)
  expect(await poses()).toMatchObject({ id: before.id, count: 13 })
  expect((await poses()).matrices).not.toEqual(added.matrices)
})

test('두 번 재시작해도 원본 모델과 배치, 렌더 자원 수가 유지된다', async ({ page }, info) => {
  const dev = info.project.name === 'dev'
  await page.goto(dev ? '/tests/e2e/scene.html' : '/')
  await waitForModels(page)
  await waitForFish(page)
  const initial = await readPlacements(page)
  const counts = await readRenderCounts(page)
  expect(new Set(initial.map(item => item.model))).toEqual(
    new Set(['wood-a', 'rock-a', 'stem-a', 'carpet-a', 'anubias-a']),
  )
  for (let i = 0; i < 2; i++) {
    if (dev) await remountAquarium(page)
    else await page.reload()
    await waitForModels(page)
    await waitForFish(page)
    expect(await readPlacements(page)).toEqual(initial)
    expect(await readRenderCounts(page)).toEqual(counts)
  }
})

test('유목 GLB 누락 시 유목만 대체하고 활착 수초와 수조를 유지한다', { tag: '@missing-wood' }, async ({ page }) => {
  await freezeWater(page)
  await page.route('**/wood-a.glb', route => route.fulfill({ status: 404 }))
  await page.goto('/')
  await waitForModels(page)
  const items = await readPlacements(page)
  expect(items.filter(item => item.model.startsWith('fallback:'))).toEqual([
    expect.objectContaining({ id: 'wood1', model: 'fallback:wood-a' }),
  ])
  expect(items.filter(item => item.parent === 'wood1' && item.model === 'anubias-a')).toHaveLength(3)
  const warnings = (await page.consoleMessages()).filter(m => m.type() === 'warning' && m.text().includes('wood-a'))
  expect(warnings).toHaveLength(1)
  expect(warnings[0].text()).toContain('임시 모델')
  await checkScene(page.locator('canvas'), 1280, 720)
})

test('탭 복귀를 반복해도 예약은 하나이고 첫 화면의 유영 자세가 이어진다', async ({ page }) => {
  await page.addInitScript(() => {
    const request = window.requestAnimationFrame.bind(window)
    const cancel = window.cancelAnimationFrame.bind(window)
    const pending = window.pendingFrames = new Set<number>()
    window.waterTimeMs = 0
    window.requestAnimationFrame = callback => {
      const id = request(() => {
        pending.delete(id)
        callback(window.waterTimeMs)
      })
      pending.add(id)
      return id
    }
    window.cancelAnimationFrame = id => {
      pending.delete(id)
      cancel(id)
    }
  })
  await page.setViewportSize({ width: 640, height: 360 })
  await page.goto('/')
  await waitForModels(page)
  await waitForFish(page)
  const samples = await page.evaluate(async () => {
    const scene = window.observedScene!
    const body = scene.getObjectByName('body') as InstancedMesh
    const pose = () => [...body.instanceMatrix.array, ...body.geometry.getAttribute('swim').array]
    const visible = (value: boolean) => {
      Object.defineProperty(document, 'hidden', { configurable: true, value: !value })
      document.dispatchEvent(new Event('visibilitychange'))
    }
    // 같은 시각을 유지한 채 R3F의 다음 그리기와 예약 취소까지 기다린다.
    async function settle(delta: number) {
      window.waterTimeMs += delta
      for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame)
    }
    const results = []
    let renders = 0
    scene.onAfterRender = () => { renders++ }
    await settle(66)
    for (let i = 0; i < 3; i++) {
      const before = pose()
      // 두 번째 전환은 그리기가 예약됐지만 아직 실행되지 않은 순간에 끼워 넣는다.
      if (i === 1) {
        window.waterTimeMs += 40
        await new Promise(requestAnimationFrame)
        visible(false)
        window.waterTimeMs += 300_000
        visible(true)
        await settle(0)
      }
      renders = 0
      visible(false)
      window.dispatchEvent(new Event('pagehide'))
      await settle(300_000)
      const hidden = { renders, pending: window.pendingFrames.size }
      visible(true)
      window.dispatchEvent(new Event('pageshow'))
      await settle(0)
      const same = pose().every((v, index) => v === before[index])
      renders = 0
      visible(true)
      await settle(40)
      const moved = pose().some((v, index) => v !== before[index])
      results.push({ hidden, same, moved, renders, pending: window.pendingFrames.size })
    }
    return results
  })
  expect(samples).toEqual(Array(3).fill({
    hidden: { renders: 0, pending: 0 }, same: true, moved: true, renders: 1, pending: 1,
  }))
})

test('품질 전환 시 같은 수조에서 실픽셀과 렌더 상한만 바뀐다', async ({ page }) => {
  await freezeWater(page)
  await page.setViewportSize({ width: 640, height: 360 })
  await page.goto('/')
  await waitForModels(page)
  await waitForFish(page)
  await page.keyboard.press('Tab')
  const quality = page.getByRole('combobox', { name: '화면 품질' })
  const canvas = page.locator('canvas')
  await expect(quality).toHaveValue('Balanced')
  await canvas.evaluate(element => element.setAttribute('data-original', 'true'))
  const ids = () => page.evaluate(() => {
    const scene = window.observedScene!
    return [scene.uuid, ...['front-glass', 'terrain', 'wood-a', 'neon-tetra'].map(name => scene.getObjectByName(name)!.uuid)]
  })
  const original = await ids()
  const presets = [['Balanced', 1, 30], ['Ambient', 0.75, 20], ['High', 1.25, 60]] as const
  let initialMemory: number[] | undefined
  for (let i = 0; i <= 10; i++) {
    const [name, scale, fps] = presets[i % presets.length]
    if (i > 0) await quality.selectOption(name)
    await expect(canvas).toHaveJSProperty('width', 640 * scale)
    await expect(canvas).toHaveJSProperty('height', 360 * scale)
    await expect(canvas).toHaveCSS('width', '640px')
    await expect(canvas).toHaveAttribute('data-original', 'true')
    expect(await ids()).toEqual(original)

    // 크기 변경 렌더가 끝난 뒤 60Hz 입력 200ms에 실제로 그린 횟수를 센다.
    const { renders, memory } = await page.evaluate(async () => {
      const frame = () => new Promise(requestAnimationFrame)
      await frame()
      await frame()
      const scene = window.observedScene!
      const previous = scene.onAfterRender
      let renders = 0
      const memory: number[] = []
      scene.onAfterRender = renderer => {
        renders++
        memory[0] = renderer.info.memory.textures
        memory[1] = renderer.info.memory.geometries
      }
      for (let i = 0; i < 12; i++) {
        window.waterTimeMs += 1000 / 60
        await frame()
      }
      await frame()
      await frame()
      scene.onAfterRender = previous
      return { renders, memory }
    })
    expect(renders).toBe(fps / 5)
    initialMemory ??= memory
    expect(memory).toEqual(initialMemory)
  }
})

test('전체 화면에서 숨긴 도구를 포인터와 키보드로 복원하고 Esc와 버튼으로 종료한다', async ({ page }) => {
  await freezeWater(page)
  await page.goto('/')
  await waitForFish(page)
  const controls = page.locator('.view-controls')
  const enter = page.getByRole('button', { name: '전체 화면', exact: true })
  const exit = page.getByRole('button', { name: '전체 화면 종료' })
  const quality = page.getByRole('combobox', { name: '화면 품질' })
  const school = () => page.evaluate(() => window.observedScene!.getObjectByName('neon-tetra')!.uuid)
  const original = await school()
  const fullscreen = () => page.evaluate(() => document.fullscreenElement === document.documentElement)

  await page.mouse.move(400, 300)
  await quality.selectOption('Ambient')
  await enter.click()
  await expect.poll(fullscreen).toBe(true)
  await expect(exit).toBeVisible()
  await expect(controls).toBeHidden({ timeout: 7000 })
  await page.mouse.move(420, 320)
  await expect(exit).toBeVisible()
  await expect(controls).toBeHidden({ timeout: 7000 })
  await page.keyboard.press('Tab')
  await expect(quality).toBeFocused()
  await expect(controls).toHaveAttribute('data-idle', '', { timeout: 7000 })
  await expect(quality).toBeVisible()
  await page.keyboard.press('Escape')
  await expect.poll(fullscreen).toBe(false)
  await expect(enter).toBeVisible()
  await enter.press('Enter')
  await expect.poll(fullscreen).toBe(true)
  await exit.click()
  await expect.poll(fullscreen).toBe(false)
  await expect(quality).toHaveValue('Ambient')
  expect(await school()).toBe(original)
})

test('전체 화면 거부 후 창 모드를 유지하고 재시도와 브라우저 종료를 반영한다', async ({ page }) => {
  await page.goto('/')
  const enter = page.getByRole('button', { name: '전체 화면', exact: true })
  await page.evaluate(() => {
    const root = document.documentElement
    const request = root.requestFullscreen.bind(root)
    root.requestFullscreen = () => {
      root.requestFullscreen = request
      return Promise.reject(new DOMException('요청 거부', 'NotAllowedError'))
    }
  })
  await enter.click()
  await expect(page.getByRole('status')).toContainText('전체 화면을 사용할 수 없습니다')
  expect(await page.evaluate(() => document.fullscreenElement)).toBeNull()
  await expect(page.locator('canvas')).toBeVisible()
  await enter.click()
  await expect(page.getByRole('button', { name: '전체 화면 종료' })).toBeVisible()
  await expect(page.getByRole('status')).toHaveCount(0)
  await page.evaluate(() => document.exitFullscreen())
  await expect(enter).toBeVisible()
  await page.mouse.click(400, 300)
  await expect(page.locator('.view-controls')).toBeHidden({ timeout: 7000 })
  await page.keyboard.press('Shift+Tab')
  await expect(enter).toBeFocused()
  expect(await enter.evaluate(button => button.matches(':focus-visible'))).toBe(true)
})

test('개발용 계측이 실제 렌더와 일치하고 숨김 구간을 따로 표시한다', async ({ page }, info) => {
  await page.goto('/?debug')
  const frames = page.locator('output')
  const panel = page.getByRole('complementary', { name: '렌더 통계' })
  await expect(page.locator('canvas')).toHaveJSProperty('width', 1280)
  if (info.project.name === 'production') {
    await expect(panel).toHaveCount(0)
    await expect(frames).toHaveCount(0)
    return
  }
  await waitForModels(page)
  await waitForFish(page)
  const counts = await readRenderCounts(page)
  expect(counts.every(n => n > 0)).toBe(true)
  await expect(panel.locator('h2').first()).toHaveText(/최근 \d+\.\d초/)
  await expect(panel.locator('dl').last().locator('dd')).toHaveText(
    counts.map((count, i) => count.toLocaleString('ko-KR') + (i === 0 ? '회' : '개')),
  )
  await expect(frames).toHaveText(/^[1-9]\d*$/)
  const before = Number(await frames.textContent())
  await expect.poll(async () => Number(await frames.textContent())).toBeGreaterThan(before)
  const sample = panel.locator('dl').first()
  await expect(sample.locator('dd')).toHaveText([/^\d+회$/, '0회', /^\d+\.\d FPS$/, /^\d+\.\d ms$/])
  // 모의 숨김은 브라우저 자체의 RAF를 멈추지 않아 직전 요청이 완료될 수 있다.
  const hiddenRenders = await page.evaluate(async () => {
    const scene = window.observedScene!
    const previous = scene.onAfterRender
    let count = 0
    scene.onAfterRender = function (...args) {
      if (document.hidden) count++
      previous.apply(this, args)
    }
    for (const value of [true, false]) {
      Object.defineProperty(document, 'hidden', { value, configurable: true })
      document.dispatchEvent(new Event('visibilitychange'))
      if (value) await new Promise(resolve => setTimeout(resolve, 350))
    }
    scene.onAfterRender = previous
    return count
  })
  expect(hiddenRenders).toBeLessThanOrEqual(1)
  await expect(sample.locator('dt').nth(1)).toHaveText(/^숨김 (?!0\.0초)\d+\.\d초$/)
  await expect(sample.locator('dd').nth(1)).toHaveText(`${hiddenRenders}회`)
  await page.setViewportSize({ width: 960, height: 540 })
  await expect(page.locator('canvas')).toHaveJSProperty('width', 960)
  await page.goto('/?debug=off')
  await expect(page.locator('canvas')).toHaveJSProperty('width', 960)
  await expect(panel).toHaveCount(0)
  await expect(frames).toHaveCount(0)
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
