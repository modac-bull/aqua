import { readFile } from 'node:fs/promises'
import { InstancedMesh } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { expect, test } from 'vitest'
import { createSwimPreview } from '../application/swimPreview'
import { quietForestSeed } from '../presets/quietForest'
import { neonTetraUrl } from '../presets/quietForestModels'
import { createTetras } from '../scene/fish/tetraMesh'
import { disposeModel } from '../scene/models'
import { createWaterClock } from '../scene/water/clock'

test('20·30·60 FPS에서 60초마다 같은 1,800틱과 열 마리의 위치·속도·자세를 재현한다', () => {
  function sample(hz: number) {
    const swim = createSwimPreview(quietForestSeed)
    const clock = createWaterClock(swim.advance)
    for (let i = 0; i <= 60 * hz; i++) clock.tick(i * 1000 / hz)
    expect(swim.tick).toBe(1800)
    expect(swim.alpha).toBe(0)
    return swim.fish
  }
  const fish = sample(60)
  expect(fish).toHaveLength(10)
  expect(new Set(fish.map(item => item.current.phase % (2 * Math.PI))).size).toBe(10)
  expect(sample(20)).toEqual(fish)
  expect(sample(30)).toEqual(fish)
})

test('같은 위치와 속도로 출발한 두 마리가 1초 안에 분리된다', () => {
  const swim = createSwimPreview(quietForestSeed)
  const [a, b] = swim.fish
  Object.assign(b.current, a.current)
  for (let i = 0; i < 10; i++) swim.advance(100)
  expect(Math.abs(a.current.x - b.current.x)).toBeGreaterThan(0.02)
})

test('표준 seed의 열 마리가 10분간 매 틱 유한한 값을 유지한다', () => {
  const swim = createSwimPreview(quietForestSeed)
  for (let i = 1; i <= 18_000; i++) {
    swim.advance(Math.ceil(i * 1000 / 30) - Math.ceil((i - 1) * 1000 / 30))
    for (const { current } of swim.fish) {
      if (!Object.values(current).every(Number.isFinite)) throw new Error(`${i}번째 입력에서 비유한 값`)
    }
  }
  expect(swim.tick).toBe(18_000)
})

test('잘못된 시간은 무시하고 긴 지연은 100ms로 제한하며 남은 시간을 이월한다', () => {
  const swim = createSwimPreview(quietForestSeed)
  for (const ms of [-1, 0, NaN, Infinity, 33]) swim.advance(ms)
  expect(swim.tick).toBe(0)
  swim.advance(10_000)
  expect(swim.tick).toBe(3)
  expect(swim.alpha).toBeCloseTo(0.99)
  swim.advance(1)
  expect(swim.tick).toBe(4)
})

test('GLB의 꼬리 기부는 몸과 겹치며 열 마리의 몸통과 지느러미는 같은 변환과 파형을 따른다', async () => {
  const data = await readFile('public' + neonTetraUrl)
  const { scene } = await new GLTFLoader().parseAsync(Uint8Array.from(data).buffer, '')
  const swim = createSwimPreview(quietForestSeed)
  const tetras = createTetras(scene, swim)
  const body = tetras.group.getObjectByName('body') as InstancedMesh
  const fins = tetras.group.getObjectByName('fins') as InstancedMesh
  const wave = body.geometry.getAttribute('swim')
  expect(body.count).toBe(10)
  expect(fins.count).toBe(10)
  expect(fins.geometry.getAttribute('swim')).toBe(wave)
  const tail = fins.geometry.getAttribute('position')
  body.geometry.computeBoundingBox()
  const rear = body.geometry.boundingBox!.min.x
  let overlap = false
  for (let i = 0; i < tail.count; i++) {
    if (tail.getX(i) > rear && tail.getX(i) < -0.012 && Math.abs(tail.getY(i)) < 0.0005) overlap = true
  }
  expect(overlap).toBe(true)
  for (let i = 0; i < 240; i++) {
    swim.advance(50)
    tetras.update()
    expect(body.instanceMatrix.array).toEqual(fins.instanceMatrix.array)
    expect(wave.array.every(Number.isFinite)).toBe(true)
  }
  tetras.dispose()
  disposeModel(scene)
})
