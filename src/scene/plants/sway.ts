import { BufferAttribute, type Mesh } from 'three'
import type { WaterPhase } from '../water/shaders'

// 복제 전에 원본 메시 한 번만 처리한다. 잎별 UV 대신 뿌리 기준 높이를 써서 잎자루와 잎이 함께 휜다.
export function swayPlant({ geometry, material }: Mesh, phase: WaterPhase) {
  const position = geometry.getAttribute('position')
  // GLB의 상대 변위를 더해 단계별 높이를 구한다. 전체 경계는 세 형태를 모두 포함한다.
  function addBend(name: string, delta?: typeof position) {
    const above = (i: number) => Math.max(0, position.getY(i) + (delta?.getY(i) ?? 0))
    let height = 0
    for (let i = 0; i < position.count; i++) height = Math.max(height, above(i))
    if (height <= 0) return false
    const bend = new BufferAttribute(new Float32Array(position.count * 2), 2)
    for (let i = 0; i < position.count; i++) {
      const y = above(i)
      bend.setXY(i, y * y / height, 2 * y / height)
    }
    geometry.setAttribute(name, bend)
    return true
  }
  if (!addBend('plantBend')) return
  const targets = geometry.morphAttributes.position
  if (targets) {
    addBend('youngBend', targets[0])
    addBend('matureBend', targets[1])
  }

  for (const part of Array.isArray(material) ? material : [material]) {
    part.onBeforeCompile = shader => {
      shader.uniforms.waterPhase = phase
      shader.vertexShader = `
        uniform float waterPhase;
        attribute vec2 plantBend;
        #ifdef USE_MORPHTARGETS
          attribute vec2 youngBend;
          attribute vec2 matureBend;
        #endif
      ` + shader.vertexShader
        .replace('#include <morphnormal_vertex>', `
          #include <morphnormal_vertex>
          vec2 bend = plantBend;
          #ifdef USE_MORPHTARGETS
            bend += (youngBend - plantBend) * morphTargetInfluences[0]
                  + (matureBend - plantBend) * morphTargetInfluences[1];
          #endif
          vec2 root = modelMatrix[3].xz;
          float wave = 8.0 * waterPhase - dot(root, vec2(18.0, 11.0));
          float drift = 13.0 * waterPhase + dot(root, vec2(29.0, -23.0));
          vec3 flow = vec3(0.035 * sin(wave) + 0.012 * sin(drift), 0.0, 0.018 * cos(drift));
          vec2 localFlow = vec2(dot(flow, normalize(modelMatrix[0].xyz)),
                                dot(flow, normalize(modelMatrix[2].xyz)));
          objectNormal.y -= bend.y * dot(objectNormal.xz, localFlow);
        `)
        .replace('#include <morphtarget_vertex>', `
          #include <morphtarget_vertex>
          transformed.xz += bend.x * localFlow;
        `)
    }
  }
}
