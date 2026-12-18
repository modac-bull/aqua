import { useEffect, useRef, type ReactNode } from 'react'
import { watchPageVisibility } from '../scene/pageVisibility'
import { AmbientSound } from './AmbientSound'
import { FullscreenButton } from './FullscreenButton'

const idleMs = 4000

export function ViewControls({ children }: { children: ReactNode }) {
  const panel = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const controls = panel.current!
    let timer: number
    function show() {
      controls.removeAttribute('data-idle')
      window.clearTimeout(timer)
      timer = window.setTimeout(() => controls.setAttribute('data-idle', ''), idleMs)
    }
    function onKey(event: KeyboardEvent) {
      // Shift+Tab의 첫 키에서 도구를 미리 열면 WebKit이 역방향 포커스를 놓친다.
      if (event.key === 'Shift') return
      const entering = controls.hasAttribute('data-idle') && !controls.contains(document.activeElement)
      show()
      if (!entering || event.key !== 'Tab' || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return
      // 마지막 버튼을 클릭한 뒤 숨겨졌어도 첫 Tab이 브라우저로 넘어가지 않게 한다.
      const tools = controls.querySelectorAll<HTMLElement>('select, button')
      event.preventDefault()
      tools[event.shiftKey ? tools.length - 1 : 0].focus({ focusVisible: true })
    }
    const unwatch = watchPageVisibility(visible => {
      if (visible) show()
      else window.clearTimeout(timer)
    })
    window.addEventListener('pointermove', show)
    window.addEventListener('pointerdown', show)
    window.addEventListener('keydown', onKey)
    document.addEventListener('fullscreenchange', show)
    return () => {
      unwatch()
      window.clearTimeout(timer)
      window.removeEventListener('pointermove', show)
      window.removeEventListener('pointerdown', show)
      window.removeEventListener('keydown', onKey)
      document.removeEventListener('fullscreenchange', show)
    }
  }, [])

  return (
    <div ref={panel} className="view-controls" role="group" aria-label="감상 도구">
      {children}
      <AmbientSound />
      <FullscreenButton />
    </div>
  )
}
