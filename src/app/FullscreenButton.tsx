import { useEffect, useRef, useState } from 'react'

function isFullscreen() {
  return document.fullscreenElement === document.documentElement
}

export function FullscreenButton() {
  const [fullscreen, setFullscreen] = useState(isFullscreen)
  const [failed, setFailed] = useState(false)
  const pending = useRef(false)
  const label = fullscreen ? '전체 화면 종료' : '전체 화면'

  useEffect(() => {
    if (!failed) return
    const timer = window.setTimeout(() => setFailed(false), 3000)
    return () => window.clearTimeout(timer)
  }, [failed])

  async function toggle() {
    if (pending.current) return
    const exiting = isFullscreen()
    pending.current = true
    setFailed(false)
    try {
      if (exiting) await document.exitFullscreen()
      else if (document.fullscreenEnabled) await document.documentElement.requestFullscreen()
      else setFailed(true)
    } catch {
      setFailed(isFullscreen() === exiting)
    } finally {
      setFullscreen(isFullscreen())
      pending.current = false
    }
  }

  useEffect(() => {
    function sync() {
      setFullscreen(isFullscreen())
      setFailed(false)
    }
    function escape(event: KeyboardEvent) {
      if (event.key === 'Escape' && !event.repeat && isFullscreen()) void toggle()
    }
    document.addEventListener('fullscreenchange', sync)
    window.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('fullscreenchange', sync)
      window.removeEventListener('keydown', escape)
    }
  }, [])

  return (
    <>
      <button type="button" className="fullscreen-button" aria-label={label} title={label} onClick={toggle}>
        <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none"
          stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <path d={fullscreen
            ? 'M3 9h6V3M15 3v6h6M21 15h-6v6M9 21v-6H3'
            : 'M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6'} />
        </svg>
      </button>
      {failed && (
        <span role="status" className="fullscreen-status">
          {fullscreen ? '전체 화면을 종료할 수 없습니다.' : '전체 화면을 사용할 수 없습니다.'}
        </span>
      )}
    </>
  )
}
