import type { Visual } from '../catalogue/types'
import type { Tone } from './iso'
import { designedVisual } from './scene/designedVisual'

/** One cache entry on the shelf. */
export interface ShelfEntry {
  readonly key: string
  /** A short fact shown above it: "used 5 min ago", "hits 50". */
  readonly meta?: string
  readonly tone?: Tone
}

/** What the shelf shows for one Step. */
export interface ShelfFrame {
  /** The policy being shown, e.g. "LRU". */
  readonly policy: string
  /** Labels under the left and right ends of the ranking. */
  readonly ends?: readonly [string, string]
  /** Left to right, `null` for an empty slot. The right end is the next victim. */
  readonly slots: readonly (ShelfEntry | null)[]
  /** An entry waiting to come in, hovering over the left end. */
  readonly incoming?: ShelfEntry
  /** An entry on its way out, past the right end. */
  readonly leaving?: ShelfEntry & { readonly reason: string }
  /** One line saying what is happening. */
  readonly caption: string
}

/**
 * Builds the cache-shelf visual for a Topic: a row of cache entries ranked by
 * the policy, keep-most on the left and next-to-evict on the right. The
 * design's StepScene draws it ("evict"), letting the learner let the eviction
 * happen or choose the victim. Frames are keyed by Step id; Steps sharing the
 * visual ease from one frame to the next.
 */
export function cacheShelfVisual(frames: Readonly<Record<string, ShelfFrame>>): Visual {
  return designedVisual('evict', frames)
}
