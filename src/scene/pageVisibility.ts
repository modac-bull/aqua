type Listener = (visible: boolean) => void

const listeners = new Set<Listener>()
let visible: boolean

function sync(event: Event) {
  const next = event.type !== 'pagehide' && !document.hidden
  if (next === visible) return
  visible = next
  for (const listener of listeners) listener(visible)
}

export function watchPageVisibility(listener: Listener) {
  if (!listeners.size) {
    visible = !document.hidden
    document.addEventListener('visibilitychange', sync)
    window.addEventListener('pagehide', sync)
    window.addEventListener('pageshow', sync)
  }
  listeners.add(listener)
  listener(visible)
  return () => {
    listeners.delete(listener)
    if (listeners.size) return
    document.removeEventListener('visibilitychange', sync)
    window.removeEventListener('pagehide', sync)
    window.removeEventListener('pageshow', sync)
  }
}
