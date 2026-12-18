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

test('개체별로 위상이 다르며 같은 seed와 활성 시간으로 유영 자세를 재현한다', () => {
  function sample(hz: number) {
    const swim = createSwimPreview(quietForestSeed)
    const clock = createWaterClock(swim.advance)
    for (let i = 0; i <= 60 * hz; i++) clock.tick(i * 1000 / hz)
    return swim.fish
  }
  const fish = sample(60)
  expect(fish).toHaveLength(10)
  expect(new Set(fish.map(item => item.current.phase % (2 * Math.PI))).size).toBe(10)
  expect(sample(20)).toEqual(fish)
  expect(sample(30)).toEqual(fish)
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
