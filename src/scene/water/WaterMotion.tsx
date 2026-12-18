import { useThree } from '@react-three/fiber'
import { useEffect } from 'react'
import type { createWaterClock } from './clock'

export function WaterMotion({ clock }: { clock: ReturnType<typeof createWaterClock> }) {
  const invalidate = useThree(state => state.invalidate)
  useEffect(() => {
    let frame = 0
    function pulse(now: number) {
      if (clock.tick(now)) invalidate()
      frame = requestAnimationFrame(pulse)
    }
    function stop() {
      cancelAnimationFrame(frame)
      clock.suspend()
    }
    function resumeIfVisible() {
      stop()
      if (!document.hidden) frame = requestAnimationFrame(pulse)
    }
    resumeIfVisible()
    document.addEventListener('visibilitychange', resumeIfVisible)
    return () => {
      stop()
      document.removeEventListener('visibilitychange', resumeIfVisible)
    }
  }, [clock, invalidate])
  return null
}
