import type { Texture, WebGLProgramParametersWithUniforms as Shader } from 'three'

export type WaterPhase = { value: number }

// 수면과 지면이 같은 월드 좌표의 파형을 읽는다. 정수 배수로 한 주기의 양 끝을 잇는다.
function waves(shader: Shader, phase: WaterPhase) {
  shader.uniforms.waterPhase = phase
  const varying = 'varying vec3 waterPosition;\n'
  shader.vertexShader = varying + shader.vertexShader.replace(
    '#include <begin_vertex>',
    `#include <begin_vertex>
     waterPosition = (modelMatrix * vec4(position, 1.0)).xyz;`,
  )
  shader.fragmentShader = varying + `
    uniform float waterPhase;
    vec3 waveNormal(vec2 p) {
      float t = waterPhase;
      vec2 slope = vec2(0.018, 0.031) * cos(dot(p, vec2(43.0, 74.0)) - 8.0*t)
                 + vec2(-0.023, 0.017) * cos(dot(p, vec2(-87.0, 64.0)) + 11.0*t)
                 + vec2(0.006, 0.015) * cos(dot(p, vec2(61.0, 158.0)) + 15.0*t)
                 + vec2(-0.009, 0.007) * cos(dot(p, vec2(-186.0, 132.0)) - 17.0*t);
      return normalize(vec3(-slope.x, 1.0, -slope.y));
    }
  ` + shader.fragmentShader
}

export function ripples(shader: Shader, phase: WaterPhase) {
  waves(shader, phase)
  shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `
    vec3 incident = normalize(waterPosition - cameraPosition);
    vec3 reflected = reflect(incident, waveNormal(waterPosition.xz));
    float edge = smoothstep(0.0, 0.12, min(vMapUv.y, 1.0 - vMapUv.y));
    float bend = (reflected.y + incident.y) * edge;
    vec2 sampleUV = vMapUv + vec2(0.0, 0.8 * bend);
    diffuseColor *= texture2D(map, sampleUV);
    diffuseColor.rgb += vec3(0.12, 0.16, 0.14) * smoothstep(0.025, 0.12, bend);
  `)
}

export function caustics(shader: Shader, phase: WaterPhase, map: Texture, surface: number) {
  waves(shader, phase)
  shader.uniforms.lightPattern = { value: map }
  shader.uniforms.waterLevel = { value: surface }
  shader.fragmentShader = 'uniform sampler2D lightPattern;\nuniform float waterLevel;\n' +
    shader.fragmentShader.replace('#include <lights_fragment_end>', `
      #include <lights_fragment_end>
      float depth = max(0.0, waterLevel - waterPosition.y);
      vec2 p = waterPosition.xz + depth * vec2(-0.18, 0.23);
      vec2 tilt = waveNormal(p).xz;
      float light = texture2D(lightPattern, (p + depth * tilt * 0.55) / 0.39).r;
      float strength = 2.0 * exp(-2.6 * depth) * smoothstep(0.1, 0.8, normal.y);
      reflectedLight.directDiffuse *= 1.0 + (light - 0.16) * strength;
    `)
}
