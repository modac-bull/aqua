import { addEffect, useThree } from '@react-three/fiber'
import { useEffect } from 'react'
import { watchPageVisibility } from '../pageVisibility'
import type { createWaterClock, FrameRate } from './clock'

type MotionProps = {
  clock: ReturnType<typeof createWaterClock>
  fps: FrameRate
  animated: boolean
  onResume?: () => void
}

export function WaterMotion({ clock, fps, animated, onResume }: MotionProps) {
  const invalidate = useThree(state => state.invalidate)
  const setFrameloop = useThree(state => state.setFrameloop)
  useEffect(() => clock.setFrameRate(fps), [clock, fps])

  useEffect(() => {
    let frame: number | undefined
    const removeEffect = addEffect(clock.advance)
    function pulse(now: number) {
      if (clock.tick(now)) invalidate()
      frame = requestAnimationFrame(pulse)
    }
    function stop() {
      if (frame !== undefined) cancelAnimationFrame(frame)
      frame = undefined
      clock.suspend()
    }
    const unwatch = watchPageVisibility(visible => {
      if (!visible) {
        stop()
        // 숨김 중에는 모델 로딩과 크기 변경으로 인한 렌더 요청도 막는다.
        setFrameloop('never')
        return
      }
      onResume?.()
      setFrameloop('demand')
      if (animated) frame = requestAnimationFrame(pulse)
    })
    return () => {
      unwatch()
      removeEffect()
      stop()
    }
  }, [clock, invalidate, setFrameloop, animated, onResume])
  return null
}
