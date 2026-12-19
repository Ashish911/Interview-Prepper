import { useCallback, useState } from 'react'

/**
 * Below this width a wide scene's text shrinks past readable. Phones fall
 * under it; the two-column player on a laptop (a stage of ~470px) doesn't.
 */
const NARROW_STAGE = 460

/**
 * Whether a visual's stage is too narrow for its wide layout, so it can switch
 * to one whose text stays readable when scaled down to fit. Follows the
 * element's own width, not the viewport's: the sidebar and the one- or
 * two-column player both change how much room a visual gets.
 *
 * Returns a callback ref: it measures the element as it mounts, before paint,
 * so a phone never sees the wide layout first, and follows it across remounts.
 */
export function useNarrowStage<T extends Element>() {
  const [narrow, setNarrow] = useState(false)

  const ref = useCallback((element: T | null) => {
    if (!element || typeof ResizeObserver === 'undefined') return
    setNarrow(element.getBoundingClientRect().width < NARROW_STAGE)
    const observer = new ResizeObserver(([entry]) => setNarrow(entry.contentRect.width < NARROW_STAGE))
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  return [ref, narrow] as const
}
