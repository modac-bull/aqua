import { Backdrop, PerspectiveCamera, RoundedBox, Shadow } from '@react-three/drei'
import { useThree } from '@react-three/fiber'
import type { TankBounds } from '../domain/tank/dimensions'
import { fitScale } from './fitScale'
import { glass } from './Tank'

const overhang = 0.01
const standHeight = 0.024
const foot = 0.004
const distance = 2

type StudioProps = { tank: TankBounds, bright?: boolean, attenuation: boolean }

export function Studio({ tank, bright = false, attenuation }: StudioProps) {
  const size = useThree(state => state.size)
  const width = tank.right - tank.left + 2 * (glass + overhang)
  const depth = tank.front - tank.back + 2 * (glass + overhang)
  const base = tank.bottom - glass
  const floor = base - standHeight
  const center = (base + tank.top) / 2
  const cameraZ = depth / 2 + distance
  const waterStart = cameraZ - tank.front

  // 수조 중심을 유지하려고 받침대 높이만큼 위쪽에도 여백을 확보한다.
  const scale = fitScale(size, { width, height: 2 * (center - floor) }) * 0.82
  if (!scale) return null
  const fov = 2 * Math.atan(size.height / (2 * distance * scale)) * 180 / Math.PI

  return (
    <>
      <PerspectiveCamera makeDefault position={[0, center, cameraZ]} fov={fov} />
      {/* 고정 정면에서 전면 유리부터 감쇠한다. 30cm 뒤쪽에서도 물의 색은 약 22%만 섞인다. */}
      {attenuation && <fog attach="fog" args={['#81afa2', waterStart, waterStart + 1]} />}
      <hemisphereLight args={['#f1f5ef', '#717c74', 1.35]} />
      <spotLight
        position={[-0.24, 0.94, 0.44]} color="#fffdf6" intensity={5} angle={0.88} penumbra={1}
        castShadow shadow-mapSize={[1024, 1024]} shadow-focus={0.49} shadow-normalBias={0.0009}
        shadow-camera-near={0.45} shadow-camera-far={1.35} shadow-intensity={0.8}
      />
      <pointLight position={[-0.16, 0.65, -1.21]} color="#dff5ef" intensity={1.15} distance={1.8} />

      <Backdrop
        position={[0, floor - 0.004, -1.4]} scale={[12, 4.2, 1.8]}
        floor={1.6} segments={48} receiveShadow={false}
      >
        <meshStandardMaterial fog={false} color={bright ? '#e8efe9' : '#36423e'} roughness={0.88} />
      </Backdrop>
      <Shadow position={[0, floor + 0.001, 0]} scale={[width * 1.42, depth * 1.7, 1]} colorStop={0.6} opacity={0.87} />
      <group position={[0, floor, 0]}>
        <mesh position={[0, foot / 2, 0]}>
          <boxGeometry args={[width - 0.02, foot, depth - 0.02]} />
          <meshStandardMaterial fog={false} color="#101412" />
        </mesh>
        <RoundedBox
          args={[width, standHeight - foot, depth]}
          position={[0, (standHeight + foot) / 2, 0]}
          radius={0.0025}
        >
          <meshStandardMaterial fog={false} color="#4d504d" metalness={0.3} roughness={0.42} />
        </RoundedBox>
      </group>
    </>
  )
}
