import { PerspectiveCamera } from '@react-three/drei'
import { Canvas, useThree } from '@react-three/fiber'
import { Component, createRef } from 'react'
import type { TankBounds } from '../domain/tank/dimensions'
import { fitScale } from './fitScale'
import { Tank } from './Tank'

const debug = import.meta.env.DEV && new URLSearchParams(location.search).has('debug')

type SceneProps = { tank: TankBounds }

function FrontView({ tank }: SceneProps) {
  const size = useThree(state => state.size)
  const scale = fitScale(size, { width: tank.right - tank.left, height: tank.top }) * 0.76
  if (!scale) return null

  // 수조의 월드 좌표를 유지하고 정면에서 수면의 깊이가 보이도록 시야각만 맞춘다.
  const distance = 2
  const fov = 2 * Math.atan(size.height / (2 * distance * scale)) * 180 / Math.PI

  return (
    <PerspectiveCamera makeDefault position={[0, tank.top / 2, tank.front + distance]} fov={fov} />
  )
}

export class TestScene extends Component<SceneProps> {
  state = { failed: false }
  frames = createRef<HTMLOutputElement>()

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
          frameloop="demand"
          role="img"
          aria-label="폭 60cm, 수위 33cm인 빈 유리 수조의 정면"
          scene={debug ? {
            onAfterRender: renderer => {
              if (this.frames.current) this.frames.current.value = String(renderer.info.render.frame)
            },
          } : undefined}
        >
          <hemisphereLight args={['#cffdff', '#214983', 0.95]} />
          <directionalLight position={[-3, 5, 2]} color="#ffefcc" intensity={4.5} />
          <directionalLight position={[3, 2, -4]} color="#60fffa" intensity={8} />
          <directionalLight position={[-2, -3, -2]} color="#518aff" intensity={2} />
          <FrontView tank={this.props.tank} />
          <Tank bounds={this.props.tank} />
        </Canvas>
        {debug && <label>렌더 프레임 <output ref={this.frames} /></label>}
      </>
    )
  }
}
