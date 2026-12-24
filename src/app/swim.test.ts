import { readFile } from 'node:fs/promises'
import { InstancedMesh } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { expect, test } from 'vitest'
import { createSession } from '../application/session'
import { createFishMover, fishRadius } from '../domain/fish/avoidance'
import { placementObstacles } from '../domain/tank/layout'
import { quietForest } from '../presets/quietForest'
import { neonTetra } from '../presets/quietForestModels'
import { createSchoolMesh } from '../scene/fish/schoolMesh'
import { disposeModel } from '../scene/models'
import { createWaterClock } from '../scene/water/clock'

const { terrain, placements, catalog } = createSession(quietForest)
const obstacles = placementObstacles(catalog, placements)
const start = () => createSession(quietForest).swim
const speciesIds = ['neon-tetra', 'guppy', 'corydoras'] as const

function school(species: typeof speciesIds[number] | 'mixed', seed: number = quietForest.seed) {
  const session = createSession({ ...quietForest, seed })
  if (species === 'neon-tetra') return session.swim
  session.beginEdit()
  if (species === 'mixed') {
    expect(session.addFish('guppy', 4)).toBe(true)
    expect(session.addFish('corydoras', 4)).toBe(true)
  } else {
    for (const { id } of session.fish) session.deleteFish(id)
    expect(session.addFish(species, 10)).toBe(true)
  }
  expect(session.applyEdit()).toBe(true)
  return session.swim
}

test('유목을 적용할 때 충돌한 개체의 두 보간 위치만 옮기고 새 충돌체를 계속 피한다', () => {
  const session = createSession(quietForest)
  const { swim } = session
  swim.advance(50)
  const before = structuredClone(swim.fish)
  session.beginEdit()
  session.movePlacement('wood1', null, [0.15, 0, 0.06])
  const spheres = placementObstacles(session.catalog, session.placements)
  function clear(f: { x: number, y: number, z: number }) {
    return spheres.every(o => Math.hypot(f.x - o.x, f.y - o.y, f.z - o.z) >= fishRadius + o.radius)
  }
  expect(before.filter(f => !clear(f.current)).map(f => f.id)).toEqual(['f3', 'f4', 'f7'])
  expect(session.applyEdit()).toBe(true)
  expect(session.swim).toBe(swim)
  expect(swim.tick).toBe(1)
  expect(swim.alpha).toBe(0.5)
  for (const [i, item] of swim.fish.entries()) {
    const from = before[i].current
    if (clear(from)) expect(item).toEqual(before[i])
    else {
      expect(clear(item.previous) && clear(item.current)).toBe(true)
      const { x, y, z } = item.current
      expect(Math.hypot(x - from.x, y - from.y, z - from.z)).toBeLessThan(0.015)
      expect(item.current.phase).toBe(from.phase)
    }
  }
  for (let i = 0; i < 300; i++) {
    swim.advance(34)
    expect(swim.fish.every(f => clear(f.current))).toBe(true)
  }
})

test('바닥이 수면 가까이 솟으면 막힌 자리 옆으로 옮기고 이후에도 수면을 넘지 않는다', () => {
  const session = createSession(quietForest)
  const { swim } = session
  const first = swim.fish[0]
  const { x, z } = first.current
  session.beginEdit()
  const stroke = session.beginTerrainStroke({ tool: 'raise', radiusMm: 30 })!
  stroke.paint(x, z)
  for (const cell of stroke.patch.cells) cell.after.heightMm = 329
  expect(session.paintTerrain(stroke.patch)).toBe(true)
  expect(session.layoutCheck?.ok).toBe(true)
  expect(session.applyEdit()).toBe(true)
  expect(Math.hypot(first.current.x - x, first.current.z - z)).toBeLessThan(0.08)
  for (let i = 0; i < 300; i++) {
    for (const { current, previous } of swim.fish) {
      for (const point of [current, previous]) {
        expect(point.y).toBeGreaterThanOrEqual(session.terrain.heightAt(point.x, point.z) + fishRadius)
        expect(point.y).toBeLessThanOrEqual(session.terrain.bounds.surface - fishRadius)
      }
    }
    swim.advance(34)
  }
})

test.each(['neon-tetra', 'mixed'] as const)('%s 20·30·60 FPS에서 60초 뒤 같은 1,800틱과 위치·속도·자세를 재현한다', species => {
  function sample(hz: 20 | 30 | 60) {
    const swim = school(species)
    const clock = createWaterClock(swim.advance)
    clock.setFrameRate(hz)
    for (let i = 0; i <= 60 * hz; i++) {
      if (clock.tick(i * 1000 / hz)) clock.advance()
    }
    expect(swim.tick).toBe(1800)
    expect(swim.alpha).toBe(0)
    return swim.fish
  }
  const fish = sample(60)
  expect(fish).toHaveLength(species === 'mixed' ? 18 : 10)
  expect(new Set(fish.map(item => item.current.phase % (2 * Math.PI))).size).toBe(fish.length)
  expect(sample(20)).toEqual(fish)
  expect(sample(30)).toEqual(fish)
})

test('같은 위치와 속도로 출발한 두 마리가 1초 안에 분리된다', () => {
  const swim = start()
  const [a, b] = swim.fish
  Object.assign(b.current, a.current)
  for (let i = 0; i < 10; i++) swim.advance(100)
  expect(Math.abs(a.current.x - b.current.x)).toBeGreaterThan(0.02)
})

test.each([
  ['x', -0.07, 0.07],
  ['y', 0.21, 0.23],
] as const)('어군이 %s축 양쪽 수역을 탐색하면서도 일정한 간격으로 왕복하지 않는다', (axis, low, high) => {
  const swim = start()
  const visits: number[] = []
  let fromLow = false
  for (let i = 1; i <= 1800; i++) {
    swim.advance(100)
    const center = swim.fish.reduce((sum, item) => sum + item.current[axis], 0) / swim.fish.length
    // 중앙 근처의 짧은 선회를 왕복으로 세지 않는다.
    if (center < low) fromLow = true
    if (fromLow && center > high) {
      visits.push(i / 10)
      fromLow = false
    }
  }
  const periods = visits.slice(1).map((time, i) => time - visits[i]).sort((a, b) => a - b)
  expect(periods.length).toBeGreaterThanOrEqual(5)
  const quartile = (q: number) => periods[Math.floor(q * periods.length)]
  expect(quartile(0.75) - quartile(0.25)).toBeGreaterThan(3)
})

const corners = speciesIds.flatMap(id => [-1, 1].map(side => ({ id, side })))
test.each(corners)('$id 앞쪽 모서리에서 뒤로 길게 밀리지 않고 돌아 나온다 (방향 $side)', ({ id, side }) => {
  const swim = school(id)
  const { previous, current } = swim.fish[0]
  Object.assign(current, {
    x: side * 0.274, y: 0.225, z: 0.124,
    vx: side * 0.02, vy: 0, vz: 0.02, yaw: Math.atan2(-1, side),
  })
  let backward = 0
  for (let i = 0; i < 90; i++) {
    swim.advance(i % 3 === 0 ? 34 : 33)
    const { x, z, yaw } = current
    const forward = (x - previous.x) * Math.cos(yaw) - (z - previous.z) * Math.sin(yaw)
    backward += Math.max(0, -forward)
  }
  expect(backward).toBeLessThan(0.005)
  expect(side * current.x).toBeLessThan(0.25)
})

test('지형과 유목이 겹친 곳이나 각 충돌체 중심에서 시작해도 물속으로 복구한다', () => {
  const move = createFishMover(terrain, obstacles)
  const trapped = { x: 0.084085, y: 0.062606, z: 0.065526 }
  for (const position of [trapped, ...obstacles]) {
    const f = { ...position, vx: 0, vy: 0, vz: 0 }
    move(f, 0)
    expect(f.y).toBeGreaterThanOrEqual(terrain.heightAt(f.x, f.z) + fishRadius)
    expect(f.y).toBeLessThanOrEqual(terrain.bounds.surface - fishRadius)
    for (const o of obstacles) {
      expect(Math.hypot(f.x - o.x, f.y - o.y, f.z - o.z)).toBeGreaterThanOrEqual(o.radius + fishRadius)
    }
  }
})

test.each([...speciesIds, 'mixed'] as const)('%s 무리가 10분간 경계를 통과하거나 갇히지 않는다', species => {
  const swim = school(species)
  const { left, right, back, front, surface } = terrain.bounds
  const anchors = swim.fish.map(({ current: { x, y, z } }) => ({ x, y, z, tick: 0 }))
  let minGap = Infinity
  let nearest = Infinity
  let longest = 0
  for (let i = 1; i <= 18_000; i++) {
    swim.advance(Math.ceil(i * 1000 / 30) - Math.ceil((i - 1) * 1000 / 30))
    for (const [index, { previous: p, current }] of swim.fish.entries()) {
      if (!Object.values(current).every(Number.isFinite)) throw new Error(`${i}번째 입력에서 비유한 값`)
      const { x, y, z } = current
      minGap = Math.min(minGap, x - left, right - x, z - back, front - z, surface - y, y - terrain.heightAt(x, z))
      // 첫 1초간 초기 겹침을 푼 뒤에는 몸통 폭(최대 약 8mm)의 두 배를 기준으로 근접을 검사한다.
      if (i >= 30) {
        for (let j = 0; j < index; j++) {
          const other = swim.fish[j].current
          nearest = Math.min(nearest, Math.hypot(x - other.x, y - other.y, z - other.z))
        }
      }
      // 두 틱 사이의 보간 선분에서 구체 중심과 가장 가까운 점을 확인한다.
      const dx = x - p.x, dy = y - p.y, dz = z - p.z
      const length2 = dx * dx + dy * dy + dz * dz
      for (const o of obstacles) {
        const u = o.x - p.x, v = o.y - p.y, w = o.z - p.z
        const t = length2 ? Math.max(0, Math.min(1, (u * dx + v * dy + w * dz) / length2)) : 0
        minGap = Math.min(minGap, Math.sqrt((u - t * dx) ** 2 + (v - t * dy) ** 2 + (w - t * dz) ** 2) - o.radius)
      }
      const a = anchors[index]
      longest = Math.max(longest, i - a.tick)
      if (Math.hypot(x - a.x, y - a.y, z - a.z) >= 0.005) Object.assign(a, { x, y, z, tick: i })
    }
  }
  expect(swim.tick).toBe(18_000)
  expect(minGap).toBeGreaterThanOrEqual(fishRadius)
  expect(longest).toBeLessThan(5 * 30)
  expect(nearest).toBeGreaterThan(0.016)
})

test('바닥에서 돌과 앞 유리 사이에 몰려도 5초 안에 다시 움직인다', () => {
  // 42초 무렵 f15가 앞쪽 돌 옆에서 오래 멈췄던 경로를 재현한다.
  const swim = school('corydoras', 120)
  const fish = swim.fish.find(item => item.id === 'f15')!
  let { x, y, z } = fish.current
  let since = 0
  for (let i = 1; i <= 1500; i++) {
    swim.advance(Math.ceil(i * 1000 / 30) - Math.ceil((i - 1) * 1000 / 30))
    const p = fish.current
    if (Math.hypot(x - p.x, y - p.y, z - p.z) >= 0.005) {
      x = p.x
      y = p.y
      z = p.z
      since = i
    }
    expect(i - since).toBeLessThan(150)
  }
})

test('잘못된 시간은 무시하고 긴 지연은 100ms로 제한하며 남은 시간을 이월한다', () => {
  const swim = start()
  for (const ms of [-1, 0, NaN, Infinity, 33]) swim.advance(ms)
  expect(swim.tick).toBe(0)
  swim.advance(10_000)
  expect(swim.tick).toBe(3)
  expect(swim.alpha).toBeCloseTo(0.99)
  swim.advance(1)
  expect(swim.tick).toBe(4)
})

test('복귀를 반복해도 남은 시간만 버리고 현재 틱과 다음 틱의 군집 상태를 유지한다', () => {
  const swim = start()
  swim.advance(66)
  const snapshot = swim.fish.map(({ current }) => ({ ...current }))
  expect(swim.alpha).toBeCloseTo(0.98)
  swim.resetAccumulator()
  swim.resetAccumulator()
  expect(swim.alpha).toBe(0)
  expect(swim.tick).toBe(1)
  expect(swim.fish.map(item => item.current)).toEqual(snapshot)
  swim.advance(33)
  expect(swim.tick).toBe(1)
  swim.advance(1)
  expect(swim.tick).toBe(2)
  const uninterrupted = start()
  uninterrupted.advance(67)
  expect(swim.fish).toEqual(uninterrupted.fish)
})

test('개체를 전부 지우고 한도까지 추가해도 몸통과 지느러미 버퍼를 재사용한다', async () => {
  const data = await readFile('public' + neonTetra.url)
  const { scene } = await new GLTFLoader().parseAsync(Uint8Array.from(data).buffer, '')
  const session = createSession(quietForest)
  const { swim } = session
  const tetras = createSchoolMesh(scene, swim, neonTetra)
  const body = tetras.group.getObjectByName('body') as InstancedMesh
  const fins = tetras.group.getObjectByName('fins') as InstancedMesh
  const buffer = body.instanceMatrix
  const wave = body.geometry.getAttribute('swim')
  session.beginEdit()
  for (const fish of session.fish) session.deleteFish(fish.id)
  tetras.update()
  expect([body.count, fins.count]).toEqual([0, 0])
  session.addFish('neon-tetra', 128)
  tetras.update()
  expect([body.count, fins.count]).toEqual([128, 128])
  expect(body.instanceMatrix).toBe(buffer)
  expect(fins.instanceMatrix.array).toEqual(buffer.array)
  expect(fins.geometry.getAttribute('swim')).toBe(wave)
  expect(wave.getX(127)).toBeCloseTo(swim.fish[127].current.phase)
  session.cancelEdit()
  tetras.update()
  expect([body.count, fins.count]).toEqual([10, 10])
  tetras.dispose()
  disposeModel(scene)
})

test('다른 어종 사이에 추가한 개체의 자세와 꼬리 위상을 같은 어종의 연속된 슬롯에 그린다', async () => {
  const session = createSession({ ...quietForest, layout: undefined })
  const { swim } = session
  session.beginEdit()
  for (const id of ['guppy', 'neon-tetra', 'corydoras', 'neon-tetra'] as const) {
    expect(session.addFish(id, 1)).toBe(true)
  }
  const data = await readFile('public' + neonTetra.url)
  const { scene } = await new GLTFLoader().parseAsync(Uint8Array.from(data).buffer, '')
  const mesh = createSchoolMesh(scene, swim, neonTetra)
  const body = mesh.group.getObjectByName('body') as InstancedMesh
  const wave = body.geometry.getAttribute('swim')
  const last = swim.fish[3].current
  expect(body.count).toBe(2)
  expect(wave.getX(1)).toBeCloseTo(last.phase)
  session.deleteFish(swim.fish[1].id)
  mesh.update()
  expect(body.count).toBe(1)
  expect(wave.getX(0)).toBeCloseTo(last.phase)
  expect(Array.from(body.instanceMatrix.array.slice(12, 15))).toEqual([last.x, last.y, last.z].map(Math.fround))
  session.cancelEdit()
  mesh.update()
  expect(body.count).toBe(0)
  expect(swim.schools.size).toBe(0)
  mesh.dispose()
  disposeModel(scene)
})

test.each(speciesIds)('%s GLB는 꼬리까지 경계 안에 있고 몸통과 지느러미는 같은 변환과 파형을 따른다', async id => {
  const species = catalog.get(id)
  if (species?.kind !== 'fish' || !species.url) throw new Error(id)
  const data = await readFile('public' + species.url)
  const { scene } = await new GLTFLoader().parseAsync(Uint8Array.from(data).buffer, '')
  const swim = school(id)
  const mesh = createSchoolMesh(scene, swim, species)
  const body = mesh.group.getObjectByName('body') as InstancedMesh
  const fins = mesh.group.getObjectByName('fins') as InstancedMesh
  const wave = body.geometry.getAttribute('swim')
  expect(body.count).toBe(10)
  expect(fins.count).toBe(10)
  expect(fins.geometry.getAttribute('swim')).toBe(wave)
  // 최대 꼬리 진폭과 회전 지연이 같은 방향으로 더해지는 경우까지 감싼다.
  for (const part of [body, fins]) {
    const p = part.geometry.getAttribute('position')
    let radius = 0
    for (let i = 0; i < p.count; i++) {
      radius = Math.max(radius, Math.hypot(p.getX(i), p.getY(i), Math.abs(p.getZ(i)) + 0.00445 + 0.0035))
    }
    expect(radius).toBeLessThanOrEqual(fishRadius)
  }
  const tail = fins.geometry.getAttribute('position')
  body.geometry.computeBoundingBox()
  const rear = body.geometry.boundingBox!.min.x
  let overlap = false
  for (let i = 0; i < tail.count; i++) {
    if (tail.getX(i) > rear && tail.getX(i) < rear + 0.001 && Math.abs(tail.getY(i)) < 0.0005) overlap = true
  }
  expect(overlap).toBe(true)
  for (let i = 0; i < 240; i++) {
    swim.advance(50)
    mesh.update()
    expect(body.instanceMatrix.array).toEqual(fins.instanceMatrix.array)
    expect(wave.array.every(Number.isFinite)).toBe(true)
  }
  swim.advance(50)
  mesh.update()
  const pose = body.instanceMatrix.array.slice()
  const tailWave = wave.array.slice()
  swim.resetAccumulator()
  mesh.update()
  expect(body.instanceMatrix.array).toEqual(pose)
  expect(fins.instanceMatrix.array).toEqual(pose)
  expect(wave.array).toEqual(tailWave)
  mesh.dispose()
  disposeModel(scene)
})
