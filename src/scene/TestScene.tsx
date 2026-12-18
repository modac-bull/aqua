import { Canvas } from '@react-three/fiber'
import { Component, createRef } from 'react'
import type { Terrain } from '../domain/tank/terrain'
import { Scenery, type SceneryProps } from './Scenery'
import { Studio } from './Studio'
import { Tank } from './Tank'
import { TerrainMesh } from './TerrainMesh'
import { TransparencyProbe } from './TransparencyProbe'
import { Bubbles } from './water/Bubbles'
import { createWaterClock } from './water/clock'
import { WaterMotion } from './water/WaterMotion'

const settings = import.meta.env.DEV ? new URLSearchParams(location.search) : null
const debug = settings?.has('debug')
const probe = settings?.get('probe')
const showWater = settings?.get('water') !== 'off'
const showRipples = showWater && settings?.get('ripples') !== 'off'
const showCaustics = showWater && settings?.get('caustics') !== 'off'
const attenuation = showWater && settings?.get('attenuation') !== 'off'
const showBubbles = showWater && settings?.get('bubbles') !== 'off'

type SceneProps = SceneryProps & { terrain: Terrain }

export class TestScene extends Component<SceneProps> {
  state = { failed: false }
  frames = createRef<HTMLOutputElement>()
  water = createWaterClock()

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

    return (
      <>
        <Canvas
          ref={this.checkContext}
          shadows="percentage"
          frameloop="demand"
          role="img"
          aria-label="돌과 유목, 수초 사이로 밝은 모래길이 이어지는 60cm 수조 정면"
          scene={debug ? {
            onAfterRender: renderer => {
              if (this.frames.current) this.frames.current.value = String(renderer.info.render.frame)
            },
          } : undefined}
        >
          <Studio tank={this.props.terrain.bounds} bright={probe === 'light'} attenuation={attenuation} />
          <Tank
            bounds={this.props.terrain.bounds}
            showGlass={settings?.get('glass') !== 'off'}
            showWater={showWater}
            ripplePhase={showRipples ? this.water.phase : undefined}
          />
          <TerrainMesh terrain={this.props.terrain} causticPhase={showCaustics ? this.water.phase : undefined} />
          {showBubbles && <Bubbles terrain={this.props.terrain} phase={this.water.phase} />}
          {(showRipples || showCaustics || showBubbles) && <WaterMotion clock={this.water} />}
          <Scenery placements={this.props.placements} catalog={this.props.catalog} />
          {(probe === 'light' || probe === 'dark') && <TransparencyProbe tank={this.props.terrain.bounds} />}
        </Canvas>
        {debug && <label>렌더 프레임 <output ref={this.frames} /></label>}
      </>
    )
  }
}
