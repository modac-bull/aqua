export function randomFor(seed: number, id: string) {
  let state = seed
  for (const char of id) state = Math.imul(state, 31) + char.charCodeAt(0)
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 2 ** 32
  }
}
