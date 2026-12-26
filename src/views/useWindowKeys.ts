import { useEffect, useEffectEvent } from 'react'

/**
 * Calls `onKey` for a key pressed anywhere on the page, bound once but always
 * seeing the latest render. Keys are left alone with a modifier held, while a
 * key is held down (so holding → can't race through a Topic), and where
 * focus has keys of its own: a form field, or a scene's controls and code.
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
  // An Element, not just an HTMLElement: a scene's focusable parts are SVG.
  if (!(target instanceof Element)) return false
  return (target instanceof HTMLElement && target.isContentEditable) || target.closest('input, textarea, select, .scene') !== null
}
