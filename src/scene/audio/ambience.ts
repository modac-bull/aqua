import { watchPageVisibility } from '../pageVisibility'
import { createLoops, sampleRate } from './loops'

const fadeSeconds = 0.08

export function createAmbience(onFailure: () => void) {
  const context = new AudioContext()
  const sources: AudioBufferSourceNode[] = []
  let output: GainNode
  let enabled = false
  let visible = false
  let unwatch: (() => void) | undefined
  let disposed = false
  let pauseTimer: number | undefined

  function dispose() {
    disposed = true
    window.clearTimeout(pauseTimer)
    unwatch?.()
    for (const source of sources) {
      source.stop()
      source.disconnect()
    }
    output?.disconnect()
    if (context.state !== 'closed') void context.close()
  }

  function failed() {
    if (!disposed) onFailure()
  }

  function suspend() {
    void context.suspend().catch(failed)
  }

  function sync() {
    window.clearTimeout(pauseTimer)
    const now = context.currentTime
    const gain = output.gain
    gain.cancelScheduledValues(now)
    if (!visible) {
      // 백그라운드에서는 페이드 타이머를 기다리지 않고 재생 시계를 멈춘다.
      gain.setValueAtTime(0, now)
      suspend()
      return
    }
    gain.setValueAtTime(context.state === 'running' ? gain.value : 0, now)
    gain.linearRampToValueAtTime(enabled ? 1 : 0, now + fadeSeconds)
    if (enabled) void context.resume().catch(failed)
    else pauseTimer = window.setTimeout(suspend, fadeSeconds * 1000)
  }

  try {
    output = context.createGain()
    output.gain.value = 0
    output.connect(context.destination)
    for (const samples of createLoops()) {
      const buffer = context.createBuffer(1, samples.length, sampleRate)
      buffer.copyToChannel(samples, 0)
      const source = context.createBufferSource()
      source.buffer = buffer
      source.loop = true
      source.connect(output)
      source.start()
      sources.push(source)
    }
    unwatch = watchPageVisibility(value => {
      visible = value
      if (enabled || !visible) sync()
    })
  } catch (error) {
    dispose()
    throw error
  }

  return {
    toggle() {
      enabled = !enabled
      sync()
      return enabled
    },
    dispose,
  }
}
