import { GradientTexture, GradientType } from '@react-three/drei'
import type { TankBounds } from '../domain/tank/dimensions'

export const glass = 0.006
const rim = 0.001

export function Tank({ bounds }: { bounds: TankBounds }) {
  const { left, right, back, front, bottom, top, surface } = bounds
  const width = right - left
  const depth = front - back
  const outerWidth = width + glass * 2

  return (
    <group>
      <mesh name="bottom" position={[0, bottom - glass / 2, 0]}>
        <boxGeometry args={[outerWidth, glass, depth + glass * 2]} />
        <meshBasicMaterial toneMapped={false}>
          <GradientTexture
            stops={[0, 0.1, 0.22, 0.7, 0.86, 1]}
            colors={['#bce2cf', '#537e70', '#203c33', '#0e211c', '#618f7c', '#162a26']}
          />
        </meshBasicMaterial>
      </mesh>
      {[left - glass / 2, right + glass / 2].map(x => (
        <group key={x} position={[x, top / 2, 0]}>
          <mesh>
            <boxGeometry args={[glass, top, depth]} />
            <meshStandardMaterial transparent opacity={0.26} depthWrite={false}>
              <GradientTexture stops={[0, 0.25, 1]} colors={['#ccf0e8', '#99bcaa', '#1e3632']} />
            </meshStandardMaterial>
          </mesh>
          <mesh position={[0, (top - rim) / 2, 0]}>
            <boxGeometry args={[glass, rim, depth]} />
            <meshBasicMaterial color="#a1c7b9" transparent opacity={0.35} />
          </mesh>
          <mesh position={[0, 0, back]}>
            <planeGeometry args={[glass, top]} />
            <meshBasicMaterial color="#15231e" transparent opacity={0.75} />
          </mesh>
          <mesh name="glass-edge" position={[0, 0, front]} rotation={[0, 0, Math.sign(x) * Math.PI / 2]}>
            <planeGeometry args={[top, glass]} />
            <meshBasicMaterial toneMapped={false}>
              <GradientTexture
                stops={[0, 0.14, 0.32, 0.72, 0.88, 1]}
                colors={['#e2fff8', '#649685', '#10372e', '#477d69', '#b9e7d7', '#335a4c']}
              />
            </meshBasicMaterial>
          </mesh>
        </group>
      ))}
      {[back - glass / 2, front + glass / 2].map(z => (
        <group key={z} position={[0, 0, z]}>
          <mesh position={[0, top / 2, 0]}>
            <boxGeometry args={[outerWidth, top, glass]} />
            <meshStandardMaterial color="#d7ede2" transparent opacity={0.04} depthWrite={false} />
          </mesh>
          <mesh position={[0, top - rim / 2, 0]}>
            <boxGeometry args={[outerWidth, rim, glass]} />
            <meshBasicMaterial color="#cbe8db" transparent opacity={z > 0 ? 0.8 : 0.28} />
          </mesh>
        </group>
      ))}
      <mesh name="water" position={[0, surface / 2, 0]}>
        <boxGeometry args={[width, surface, depth]} />
        <meshBasicMaterial transparent opacity={0.43} depthWrite={false} toneMapped={false}>
          <GradientTexture
            type={GradientType.Radial} width={256} size={256}
            repeat={[0.86, 0.5]} offset={[0.07, 0]}
            stops={[0, 0.42, 0.85, 1]} colors={['#d7ffed', '#69a097', '#09241f', '#061414']}
          />
        </meshBasicMaterial>
      </mesh>
      <mesh name="surface" position={[0, surface, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[width, depth]} />
        <meshBasicMaterial transparent opacity={0.86} depthWrite={false} toneMapped={false}>
          <GradientTexture
            stops={[0, 0.05, 0.12, 0.55, 0.9, 1]}
            colors={['#ffffff', '#cbf8e8', '#366256', '#6e9489', '#78988c', '#d0f6ee']}
          />
        </meshBasicMaterial>
      </mesh>
    </group>
  )
}
