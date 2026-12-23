import { useEffect, useRef, type ReactNode } from 'react'
import { watchPageVisibility } from '../scene/pageVisibility'
import type { EditTool } from '../scene/TestScene'
import { AmbientSound } from './AmbientSound'
import { FullscreenButton } from './FullscreenButton'

const idleMs = 4000

type Props = { children: ReactNode, editing: boolean, tool?: EditTool, onToggleEdit(): void }

export function ViewControls({ children, editing, tool, onToggleEdit }: Props) {
  const panel = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const controls = panel.current!
    if (editing) {
      controls.removeAttribute('data-idle')
      return
    }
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
  }, [editing])

  return (
    <div ref={panel} className="view-controls" role="group" aria-label={editing ? '편집 도구' : '감상 도구'}>
      {children}
      <button type="button" onClick={onToggleEdit} aria-label={editing ? '편집 취소' : '편집'}>
        <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none"
          stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <path d={editing ? 'M6 6l12 12M6 18L18 6' : 'M4 16l12-12a3 3 0 0 1 4 4L8 20l-5 1zM14 6l4 4'} />
        </svg>
        {editing ? '취소' : '편집'}
      </button>
      <AmbientSound />
      <FullscreenButton />
      {editing && (
        <span className="camera-guide" role="status">
          <strong>편집 중</strong>
          {tool?.tool === 'fish' ? '물고기를 눌러 선택 · 빈 곳에서 회전 · 휠로 줌'
            : tool ? '바닥을 드래그 · Esc로 한 획 취소 · 빈 곳에서 회전 · 휠로 줌'
            : '대상 드래그로 이동 · 빈 곳에서 회전 · 휠로 줌 · 우클릭 드래그로 시점 이동'}
        </span>
      )}
    </div>
  )
}
