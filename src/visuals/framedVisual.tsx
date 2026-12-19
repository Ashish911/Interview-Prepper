import { AnimatePresence, motion } from 'motion/react'
import type { ReactNode } from 'react'
import type { Visual, VisualProps } from '../catalogue/types'
import { enter, leave } from '../views/motion'
import { IsoGrid } from './iso'
import { useNarrowStage } from './useNarrowStage'

interface ViewBox {
  readonly x: number
  readonly y: number
  readonly width: number
  readonly height: number
}

/** How one kind of framed visual names, describes and draws its frames. */
interface Framing<F> {
  /** Prefixes the SVG's ids, e.g. "shelf". */
  readonly idPrefix: string
  /** Names the figure, e.g. "LRU eviction visual". */
  readonly label: (frame: F) => string
  /** Says in words what a frame shows, for assistive tech. */
  readonly describe: (frame: F) => string
  /** The scene's view box, in the wide layout or the narrow one. */
  readonly viewBox: (narrow: boolean) => ViewBox
  /** Draws a frame inside the SVG, in the wide layout or the narrow one. */
  readonly draw: (frame: F, narrow: boolean) => ReactNode
}

/**
 * Builds a visual that shows one frame per Step, keyed by Step id, so Steps
 * sharing it animate from one frame to the next. It owns the shell every such
 * visual needs: finding the Step's frame, choosing the narrow layout when the
 * stage is too narrow for the wide one, the described SVG on its grid, and the
 * caption. It reports the Steps it has frames for, so the catalogue's integrity
 * checks can catch a Step left without one.
 */
export function framedVisual<F extends { readonly caption: string }>(
  frames: Readonly<Record<string, F>>,
  { idPrefix, label, describe, viewBox, draw }: Framing<F>,
): Visual {
  function FramedVisual({ step }: VisualProps) {
    const [figure, narrow] = useNarrowStage<HTMLElement>()
    const frame = frames[step.id]
    if (!frame) return null
    const box = viewBox(narrow)
    const descId = `${idPrefix}-desc-${step.id}`

    return (
      <figure ref={figure} className={narrow ? 'visual visual--compact' : 'visual'} aria-label={label(frame)}>
        <svg
          viewBox={`${box.x} ${box.y} ${box.width} ${box.height}`}
          className="visual__svg"
          role="img"
          aria-labelledby={descId}
        >
          <desc id={descId}>{describe(frame)}</desc>
          <IsoGrid width={box.x + box.width} height={box.y + box.height} id={`${idPrefix}-grid`} />
          {draw(frame, narrow)}
        </svg>
        <figcaption className="visual__caption">
          {/* The new caption replaces the old one in place. */}
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={frame.caption}
              className="visual__caption-text"
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0, transition: enter }}
              exit={{ opacity: 0, transition: leave }}
            >
              {frame.caption}
            </motion.span>
          </AnimatePresence>
        </figcaption>
      </figure>
    )
  }
  return Object.assign(FramedVisual, { stepIds: Object.keys(frames) })
}
