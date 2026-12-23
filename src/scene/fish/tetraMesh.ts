import {
  DynamicDrawUsage, Euler, Group, InstancedBufferAttribute, InstancedMesh, Matrix4, Mesh,
  type WebGLProgramParametersWithUniforms as Shader,
} from 'three'
import type { SwimPreview } from '../../application/swimPreview'

// 두 메시 모두 같은 X 단면에 같은 위상·진폭·회전 지연을 적용한다.
function deform(shader: Shader) {
  shader.vertexShader = 'attribute vec3 swim;\n' + shader.vertexShader
    .replace('#include <beginnormal_vertex>', `
      #include <beginnormal_vertex>
      float u = clamp((0.010 - position.x) / 0.030, 0.0, 1.0);
      float angle = swim.x - 3.6 * u;
      float wave = swim.y * sin(angle) + swim.z;
      float slope = -u * (2.0 * wave - 3.6 * u * swim.y * cos(angle)) / 0.030;
      objectNormal.x -= slope * objectNormal.z;
    `)
    .replace('#include <begin_vertex>', `
      #include <begin_vertex>
      transformed.z += u * u * wave;
    `)
}

function lerp(a: number, b: number, alpha: number) {
  return a + (b - a) * alpha
}

export function createTetras(model: Group, swim: SwimPreview) {
  const group = new Group()
  group.name = model.name
  const wave = new InstancedBufferAttribute(new Float32Array(swim.capacity * 3), 3).setUsage(DynamicDrawUsage)
  const parts: InstancedMesh[] = []
  model.traverse(node => {
    if (!(node instanceof Mesh)) return
    node.geometry.setAttribute('swim', wave)
    const material = node.material
    material.onBeforeCompile = deform
    if (material.transparent) {
      material.depthWrite = false
      material.forceSinglePass = true
    }
    const part = new InstancedMesh(node.geometry, material, swim.capacity)
    part.count = swim.fish.length
    part.name = node.name
    part.frustumCulled = false
    part.instanceMatrix.setUsage(DynamicDrawUsage)
    parts.push(part)
    group.add(part)
  })
  const matrix = new Matrix4()
  const rotation = new Euler(0, 0, 0, 'YXZ')

  function update() {
    const { fish, alpha } = swim
    for (let i = 0; i < fish.length; i++) {
      const { previous: a, current: b } = fish[i]
      rotation.set(0, lerp(a.yaw, b.yaw, alpha), lerp(a.pitch, b.pitch, alpha))
      matrix.makeRotationFromEuler(rotation).setPosition(
        lerp(a.x, b.x, alpha), lerp(a.y, b.y, alpha), lerp(a.z, b.z, alpha),
      )
      for (const part of parts) part.setMatrixAt(i, matrix)
      wave.setXYZ(i, lerp(a.phase, b.phase, alpha) % (2 * Math.PI),
        lerp(a.amplitude, b.amplitude, alpha), lerp(a.bend, b.bend, alpha))
    }
    wave.needsUpdate = true
    for (const part of parts) {
      part.count = fish.length
      part.instanceMatrix.needsUpdate = true
    }
  }

  return { group, update, dispose: () => parts.forEach(part => part.dispose()) }
}
