import { useLayoutEffect, useRef, useState } from 'react'

/**
 * Whether an element is narrower than `below` CSS pixels, so a visual can pick
 * a layout whose text stays readable when it is scaled down to fit. Follows
 * the element's own width, not the viewport's: the sidebar and the one- or
 * two-column player both change how much room a visual gets.
 */
export function useNarrow<T extends Element>(below: number) {
  const ref = useRef<T>(null)
  const [narrow, setNarrow] = useState(false)

  useLayoutEffect(() => {
    const element = ref.current
    if (!element || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(([entry]) => setNarrow(entry.contentRect.width < below))
    observer.observe(element)
    return () => observer.disconnect()
  }, [below])

  return [ref, narrow] as const
}
