import { BufferAttribute, type Mesh } from 'three'
import type { WaterPhase } from '../water/shaders'

// 복제 전에 원본 메시 한 번만 처리한다. 잎별 UV 대신 뿌리 기준 높이를 써서 잎자루와 잎이 함께 휜다.
export function swayPlant({ geometry, material }: Mesh, phase: WaterPhase) {
  const position = geometry.getAttribute('position')
  geometry.computeBoundingBox()
  const height = geometry.boundingBox!.max.y
  if (height <= 0) return

  // 높이의 제곱에 비례하는 변위와 법선 보정용 기울기. 지면 아래는 둘 다 0이다.
  const bend = new BufferAttribute(new Float32Array(position.count * 2), 2)
  for (let i = 0; i < position.count; i++) {
    const y = Math.max(0, position.getY(i))
    bend.setXY(i, y * y / height, 2 * y / height)
  }
  geometry.setAttribute('plantBend', bend)

  for (const part of Array.isArray(material) ? material : [material]) {
    part.onBeforeCompile = shader => {
      shader.uniforms.waterPhase = phase
      shader.vertexShader = 'uniform float waterPhase;\nattribute vec2 plantBend;\n' + shader.vertexShader
        .replace('#include <beginnormal_vertex>', `
          #include <beginnormal_vertex>
          vec2 root = modelMatrix[3].xz;
          float wave = 8.0 * waterPhase - dot(root, vec2(18.0, 11.0));
          float drift = 13.0 * waterPhase + dot(root, vec2(29.0, -23.0));
          vec3 flow = vec3(0.035 * sin(wave) + 0.012 * sin(drift), 0.0, 0.018 * cos(drift));
          vec2 localFlow = vec2(dot(flow, normalize(modelMatrix[0].xyz)),
                                dot(flow, normalize(modelMatrix[2].xyz)));
          objectNormal.y -= plantBend.y * dot(objectNormal.xz, localFlow);
        `)
        .replace('#include <begin_vertex>', `
          #include <begin_vertex>
          transformed.xz += plantBend.x * localFlow;
        `)
    }
  }
}
