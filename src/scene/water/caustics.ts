import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RedFormat, RepeatWrapping } from 'three'

// 이웃한 빛의 경계가 부드럽게 이어지는 한 장의 타일을 만든다.
export function causticTexture() {
  const size = 256
  const cells = 6
  const pixels = new Uint8Array(size * size)
  const points = Array.from({ length: cells * cells }, (_, i) => [
    0.5 + 0.38 * Math.sin(i * 82.3), 0.5 + 0.38 * Math.cos(i * 17.6),
  ])
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x * cells / size
      const v = y * cells / size
      let first = Infinity
      let second = Infinity
      for (let j = Math.floor(v) - 1; j <= Math.floor(v) + 1; j++) {
        for (let i = Math.floor(u) - 1; i <= Math.floor(u) + 1; i++) {
          const index = (j + cells) % cells * cells + (i + cells) % cells
          const point = points[index]
          const d = (u - i - point[0]) ** 2 + (v - j - point[1]) ** 2
          second = Math.min(second, Math.max(first, d))
          first = Math.min(first, d)
        }
      }
      const edge = Math.sqrt(second) - Math.sqrt(first)
      pixels[y * size + x] = 255 * Math.exp(-110 * edge * edge)
    }
  }
  const map = new DataTexture(pixels, size, size, RedFormat)
  map.wrapS = map.wrapT = RepeatWrapping
  map.magFilter = LinearFilter
  map.minFilter = LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.needsUpdate = true
  return map
}
