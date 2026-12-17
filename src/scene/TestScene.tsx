import { Canvas, useThree } from '@react-three/fiber'
import { Component, createRef } from 'react'
import { fitScale } from './fitScale'

const debug = import.meta.env.DEV && new URLSearchParams(location.search).has('debug')

function TestGeometry() {
  const viewport = useThree(state => state.viewport)
  const scale = fitScale(viewport, { width: 0.48, height: 0.46 })

  return (
    <group scale={scale}>
      <mesh rotation={[-0.33, 0.32, 0.76]}>
        <torusKnotGeometry args={[0.1, 0.032, 320, 64]} />
        <meshStandardMaterial color="#49bdb7" roughness={0.38} metalness={0.23} />
      </mesh>
      <mesh position={[-0.135, 0.155, 0.06]}>
        <sphereGeometry args={[0.022, 48, 32]} />
        <meshStandardMaterial color="#ffb35a" emissive="#9b4610" roughness={0.4} />
      </mesh>
    </group>
  )
}

export class TestScene extends Component {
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
          orthographic
          camera={{ zoom: 1600 }}
          frameloop="demand"
          role="img"
          aria-label="청록색 매듭과 호박색 구가 떠 있는 3D 테스트 장면"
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
          <TestGeometry />
        </Canvas>
        {debug && <label>렌더 프레임 <output ref={this.frames} /></label>}
      </>
    )
  }
}
