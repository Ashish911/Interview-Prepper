import { useEffect, useEffectEvent } from 'react'

/**
 * Calls `onKey` for a key pressed anywhere on the page, bound once but always
 * seeing the latest render. Keys are left alone with a modifier held, while a
 * key is held down (so holding → can't race through a Topic), and where
 * focus has keys of its own: a form field (a scene's sliders among them), or
 * a scene's code, which scrolls with the arrows.
 */
export function useWindowKeys(onKey: (event: KeyboardEvent) => void) {
  const handle = useEffectEvent((event: KeyboardEvent) => {
    if (event.defaultPrevented || event.repeat || event.altKey || event.ctrlKey || event.metaKey) return
    if (hasOwnKeys(event.target)) return
    onKey(event)
  })
  useEffect(() => {
    const listener = (event: KeyboardEvent) => handle(event)
    window.addEventListener('keydown', listener)
    return () => window.removeEventListener('keydown', listener)
  }, [])
}

function hasOwnKeys(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false
  return target.isContentEditable || target.closest('input, textarea, select, .cx') !== null
}
