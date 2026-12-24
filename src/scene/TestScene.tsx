import { Canvas } from '@react-three/fiber'
import { Component, createRef, type ReactNode } from 'react'
import type { SwimPreview } from '../application/swimPreview'
import type { Terrain } from '../domain/tank/terrain'
import type { TerrainBrush } from '../domain/tank/terrainBrush'
import { FishInput } from './fish/FishInput'
import { FishSchool } from './fish/FishSchool'
import { PlacementInput, type PlacementActions } from './PlacementInput'
import { RenderStats } from './RenderStats'
import { Scenery, type SceneryProps } from './Scenery'
import { Studio } from './Studio'
import { Tank } from './Tank'
import { TerrainInput, type TerrainActions } from './TerrainInput'
import { TerrainMesh } from './TerrainMesh'
import { TransparencyProbe } from './TransparencyProbe'
import { Bubbles } from './water/Bubbles'
import { createWaterClock, type FrameRate } from './water/clock'
import { WaterMotion } from './water/WaterMotion'

const settings = import.meta.env.DEV ? new URLSearchParams(location.search) : null
const debug = import.meta.env.DEV && settings?.has('debug') && settings.get('debug') !== 'off'
const probe = settings?.get('probe')
const showWater = settings?.get('water') !== 'off'
const showRipples = showWater && settings?.get('ripples') !== 'off'
const showCaustics = showWater && settings?.get('caustics') !== 'off'
const attenuation = showWater && settings?.get('attenuation') !== 'off'
const showBubbles = showWater && settings?.get('bubbles') !== 'off'
const showFish = settings?.get('fish') !== 'off'
const showSway = settings?.get('sway') !== 'off'

export type EditorActions = PlacementActions & TerrainActions & { selectFish(id: string): void }
export type EditTool = TerrainBrush | { tool: 'fish', id?: string }

type SceneProps = SceneryProps & {
  terrain: Terrain
  swim: SwimPreview
  quality: { fps: FrameRate, dpr: number }
  editor?: EditorActions
  tool?: EditTool
  selectedId?: string
  children?: ReactNode
}

export class TestScene extends Component<SceneProps> {
  state = { failed: false }
  stats = debug ? createRef<RenderStats>() : null
  water = createWaterClock(showFish ? ms => this.props.swim.advance(ms) : undefined)

  // 실제 장면의 캔버스에서 한 번 만든 컨텍스트를 Three.js가 그대로 사용한다.
  checkContext = (canvas: HTMLCanvasElement | null) => {
    if (!canvas) return
    try {
      if (canvas.getContext('webgl2', { antialias: true })) return
    } catch {
      // 브라우저가 컨텍스트 생성을 차단하면 null 대신 예외를 던질 수도 있다.
    }
    this.setState({ failed: true })
  }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (this.state.failed) {
      return (
        <section role="alert">
          <h1>3D 장면을 열 수 없습니다</h1>
          <p>WebGL 2를 지원하는 브라우저에서 그래픽 가속을 켠 뒤 새로고침해 주세요.</p>
        </section>
      )
    }

    const { terrain, swim, placements, catalog, editor, tool } = this.props
    const editing = !!editor
    const widthCm = Math.round((terrain.bounds.right - terrain.bounds.left) * 100)
    const schools = showFish ? [...swim.schools] : []
    const hasFish = schools.length > 0
    const hasScenery = placements.length > 0
    const animated = showRipples || showCaustics || showBubbles || hasFish || (showSway && hasScenery)
    const description = hasFish ? schools.map(([model, count]) => `${model.name} ${count}마리`).join(', ') + '가 헤엄치는'
      : hasScenery ? '수초 사이로 모래길이 이어지는' : '빈'
    return (
      <>
        <Canvas
          ref={this.checkContext}
          shadows="percentage"
          frameloop="demand"
          dpr={this.props.quality.dpr}
          role="img"
          aria-label={editing ? `${widthCm}cm 수조 편집` : `${description} ${widthCm}cm 수조 정면`}
          scene={debug ? {
            onAfterRender: renderer => this.stats?.current?.record(renderer),
          } : undefined}
        >
          <Studio tank={terrain.bounds} bright={probe === 'light'} attenuation={attenuation} editing={editing} />
          <Tank
            bounds={terrain.bounds}
            showGlass={settings?.get('glass') !== 'off'}
            showWater={showWater}
            ripplePhase={showRipples ? this.water.phase : undefined}
          />
          <TerrainMesh key={terrain.grid.cols + 'x' + terrain.grid.rows} terrain={terrain}
            causticPhase={showCaustics ? this.water.phase : undefined} />
          {showBubbles && <Bubbles terrain={terrain} phase={this.water.phase} />}
          {hasFish && <group name="fish">
            {schools.map(([species]) => <FishSchool key={species.id} species={species} swim={swim} />)}
          </group>}
          <WaterMotion
            clock={this.water} fps={this.props.quality.fps} animated={animated || editing}
            onResume={hasFish ? swim.resetAccumulator : undefined}
          />
          {(hasScenery || editing) && <Scenery placements={placements} catalog={catalog} phase={showSway ? this.water.phase : undefined} />}
          {editor && !tool &&
            <PlacementInput actions={editor} selectedId={this.props.selectedId} terrain={terrain} placements={placements} />}
          {editor && tool && (tool.tool === 'fish'
            ? showFish && <FishInput swim={swim} id={tool.id} select={editor.selectFish} />
            : <TerrainInput actions={editor} terrain={terrain} brush={tool} />)}
          {(probe === 'light' || probe === 'dark') && <TransparencyProbe tank={terrain.bounds} />}
        </Canvas>
        {this.props.children}
        {debug && <RenderStats ref={this.stats} />}
      </>
    )
  }
}
