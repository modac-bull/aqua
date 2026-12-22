import { Raycaster, Vector2, type Camera } from 'three'
import { watchPageVisibility } from './pageVisibility'

type Drag = {
  move(ray: Raycaster, event: PointerEvent): void
  finish(commit: boolean): void
}

export function bindEditPointer(
  canvas: HTMLCanvasElement, camera: Camera,
  begin: (ray: Raycaster, event: PointerEvent) => Drag | undefined,
  hover?: (ray: Raycaster | null) => void,
) {
  const ray = new Raycaster()
  const pointer = new Vector2()
  const cursor = canvas.style.cursor
  let active: { id: number, drag: Drag } | undefined

  function aim(event: PointerEvent) {
    const box = canvas.getBoundingClientRect()
    pointer.set(2 * (event.clientX - box.left) / box.width - 1, 1 - 2 * (event.clientY - box.top) / box.height)
    ray.setFromCamera(pointer, camera)
    return ray
  }
  function start(event: PointerEvent) {
    if (active || event.button !== 0 || !event.isPrimary || event.ctrlKey || event.metaKey || event.shiftKey) return
    const drag = begin(aim(event), event)
    if (!drag) return
    // 대상이 잡힌 입력만 OrbitControls보다 먼저 소비한다.
    event.stopImmediatePropagation()
    canvas.setPointerCapture(event.pointerId)
    active = { id: event.pointerId, drag }
  }
  function move(event: PointerEvent) {
    if (!active) hover?.(event.buttons ? null : aim(event))
    else if (event.pointerId === active.id) active.drag.move(aim(event), event)
  }
  function finish(event?: PointerEvent) {
    if (!active || (event && event.pointerId !== active.id)) return
    const { id, drag } = active
    active = undefined
    const commit = event?.type === 'pointerup'
    if (commit) drag.move(aim(event), event)
    drag.finish(commit)
    canvas.style.cursor = cursor
    if (canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id)
  }
  function escape(event: KeyboardEvent) {
    if (!active || event.key !== 'Escape') return
    event.stopPropagation()
    event.preventDefault()
    finish()
  }

  const controller = new AbortController()
  const options = { signal: controller.signal, capture: true }
  canvas.addEventListener('pointerdown', start, options)
  canvas.addEventListener('pointermove', move, options)
  canvas.addEventListener('pointerup', finish, options)
  canvas.addEventListener('pointercancel', finish, options)
  canvas.addEventListener('lostpointercapture', finish, options)
  if (hover) canvas.addEventListener('pointerleave', () => hover(null), options)
  window.addEventListener('keydown', escape, options)
  window.addEventListener('blur', () => finish(), { signal: controller.signal })
  const unwatch = watchPageVisibility(visible => { if (!visible) finish() })
  return () => {
    controller.abort()
    unwatch()
    finish()
    hover?.(null)
  }
}
