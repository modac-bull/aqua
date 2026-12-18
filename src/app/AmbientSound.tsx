import { useEffect, useRef, useState } from 'react'
import { createAmbience } from '../scene/audio/ambience'

export function AmbientSound() {
  const sound = useRef<ReturnType<typeof createAmbience> | null>(null)
  const [status, setStatus] = useState<'off' | 'on' | 'failed'>('off')
  const enabled = status === 'on'

  function release() {
    sound.current?.dispose()
    sound.current = null
  }

  useEffect(() => release, [])

  function toggle() {
    function failed() {
      release()
      setStatus('failed')
    }
    try {
      sound.current ??= createAmbience(failed)
      setStatus(sound.current.toggle() ? 'on' : 'off')
    } catch {
      failed()
    }
  }

  return (
    <button
      type="button"
      className="ambient-sound"
      aria-label={status === 'failed' ? '환경음 재시도' : '환경음'}
      aria-pressed={enabled}
      title={enabled ? '환경음 끄기' : '환경음 켜기'}
      onClick={toggle}
    >
      <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none"
        stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 9h4l5-4v14l-5-4H3z" />
        <path d={enabled ? 'M16 8a6 6 0 0 1 0 8M19 5a10 10 0 0 1 0 14' : 'M16 10l5 5m0-5-5 5'} />
      </svg>
      {status === 'failed' && <span role="status">환경음 재시도</span>}
    </button>
  )
}
