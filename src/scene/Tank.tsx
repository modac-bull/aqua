import { GradientTexture, GradientType } from '@react-three/drei'
import type { TankBounds } from '../domain/tank/dimensions'
import { ripples, type WaterPhase } from './water/shaders'

export const glass = 0.006
const rim = 0.001

// 정면 카메라가 수면 아래에 있다. 수조 내부(기본 순서 0)는 수면 앞, 물의 전면 색층 뒤에 그린다.
const order = { back: -3, side: -2, surface: -1, water: 1, front: 2, rim: 3 }

type TankProps = { bounds: TankBounds, showGlass?: boolean, showWater?: boolean, ripplePhase?: WaterPhase }

export function Tank({ bounds, showGlass = true, showWater = true, ripplePhase }: TankProps) {
  const { left, right, back, front, bottom, top, surface } = bounds
  const width = right - left
  const depth = front - back
  const outerWidth = width + glass * 2

  return (
    <group>
      <mesh name="bottom" visible={showGlass} position={[0, bottom - glass / 2, 0]}>
        <boxGeometry args={[outerWidth, glass, depth + glass * 2]} />
        {/* 0mm 바닥재와 맞닿은 유리의 깊이만 뒤로 보내 줄무늬를 막는다. */}
        <meshBasicMaterial fog={false} toneMapped={false} polygonOffset polygonOffsetUnits={2}>
          <GradientTexture
            stops={[0, 0.1, 0.22, 0.7, 0.86, 1]}
            colors={['#bce2cf', '#537e70', '#203c33', '#0e211c', '#618f7c', '#162a26']}
          />
        </meshBasicMaterial>
      </mesh>
      {[left - glass / 2, right + glass / 2].map(x => (
        <group key={x} visible={showGlass} position={[x, top / 2, 0]}>
          <mesh name="side-glass" renderOrder={order.side}>
            <boxGeometry args={[glass, top, depth]} />
            <meshStandardMaterial fog={false} transparent opacity={0.26} depthWrite={false}>
              <GradientTexture stops={[0, 0.25, 1]} colors={['#ccf0e8', '#99bcaa', '#1e3632']} />
            </meshStandardMaterial>
          </mesh>
          <mesh position={[0, (top - rim) / 2, 0]} renderOrder={order.side}>
            <boxGeometry args={[glass, rim, depth]} />
            <meshBasicMaterial fog={false} color="#a1c7b9" transparent opacity={0.35} depthWrite={false} />
          </mesh>
          <mesh position={[0, 0, back]} renderOrder={order.back}>
            <planeGeometry args={[glass, top]} />
            <meshBasicMaterial fog={false} color="#15231e" transparent opacity={0.75} depthWrite={false} />
          </mesh>
          <mesh name="glass-edge" position={[0, 0, front]} rotation={[0, 0, Math.sign(x) * Math.PI / 2]}>
            <planeGeometry args={[top, glass]} />
            <meshBasicMaterial fog={false} toneMapped={false}>
              <GradientTexture
                stops={[0, 0.14, 0.32, 0.72, 0.88, 1]}
                colors={['#e2fff8', '#649685', '#10372e', '#477d69', '#b9e7d7', '#335a4c']}
              />
            </meshBasicMaterial>
          </mesh>
        </group>
      ))}
      {[back - glass / 2, front + glass / 2].map(z => (
        <group key={z} visible={showGlass} position={[0, 0, z]}>
          <mesh
            name={z > 0 ? 'front-glass' : 'back-glass'}
            renderOrder={z > 0 ? order.front : order.back}
            position={[0, top / 2, 0]}
          >
            <boxGeometry args={[outerWidth, top, glass]} />
            <meshStandardMaterial fog={false} color="#d7ede2" transparent opacity={0.04} depthWrite={false} />
          </mesh>
          <mesh position={[0, top - rim / 2, 0]} renderOrder={z > 0 ? order.rim : order.back}>
            <boxGeometry args={[outerWidth, rim, glass]} />
            <meshBasicMaterial fog={false} color="#cbe8db" transparent opacity={z > 0 ? 0.8 : 0.28} depthWrite={false} />
          </mesh>
        </group>
      ))}
      <mesh name="water" visible={showWater} renderOrder={order.water} position={[0, surface / 2, 0]}>
        <boxGeometry args={[width, surface, depth]} />
        {/* 비스듬히 볼 때 바닥재 단면과 겹친 물의 색층이 줄무늬로 갈라지지 않게 한다. */}
        <meshBasicMaterial fog={false} transparent opacity={0.43} depthWrite={false} toneMapped={false}
          polygonOffset polygonOffsetFactor={-1}>
          <GradientTexture
            type={GradientType.Radial} width={256} size={256}
            repeat={[0.86, 0.5]} offset={[0.07, 0]}
            stops={[0, 0.42, 0.85, 1]} colors={['#d7ffed', '#69a097', '#09241f', '#061414']}
          />
        </meshBasicMaterial>
      </mesh>
      <mesh
        name="surface" visible={showWater} renderOrder={order.surface}
        position={[0, surface, 0]} rotation={[Math.PI / 2, 0, 0]}
      >
        <planeGeometry args={[width, depth]} />
        <meshBasicMaterial
          fog={false} transparent opacity={0.86} depthWrite={false} toneMapped={false}
          onBeforeCompile={ripplePhase && (shader => ripples(shader, ripplePhase))}
        >
          <GradientTexture
            stops={[0, 0.05, 0.12, 0.55, 0.9, 1]}
            colors={['#ffffff', '#cbf8e8', '#366256', '#6e9489', '#78988c', '#d0f6ee']}
          />
        </meshBasicMaterial>
      </mesh>
    </group>
  )
}
