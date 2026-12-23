import type { Visual } from '../catalogue/types'
import type { Tone } from './iso'
import { designedVisual } from './scene/designedVisual'

/** Something that happens at a moment. */
export interface TimelineEvent {
  /** Stable across frames, so a pin slides rather than reappears. */
  readonly id: string
  /** Where on the line, from 0 (start) to 1 (end). */
  readonly at: number
  /** On the pin's plate. About 14 characters. */
  readonly label: string
  /** A short line under the plate. About 22 characters. */
  readonly detail?: string
  readonly tone?: Tone
}

/** Something that lasts: a window, a phase, a wait. */
export interface TimelineRange {
  readonly id: string
  readonly from: number
  readonly to: number
  /** About 16 characters. */
  readonly label: string
  readonly tone?: Tone
}

/** What the timeline shows for one Step. */
export interface TimelineFrame {
  readonly title: string
  /** What the line's two ends stand for, e.g. ["t = 0", "60 s"]. */
  readonly ends?: readonly [string, string]
  /** In time order, at most six. */
  readonly events: readonly TimelineEvent[]
  /** At most three, drawn as bands along the line. */
  readonly ranges?: readonly TimelineRange[]
  readonly caption: string
}

/**
 * Builds the timeline visual for a Topic: a line through time with pinned
 * moments and bands for what lasts, for Steps that teach a sequence (retries
 * and their backoff, a rollout, a window's reset). Wide stages run it left to
 * right; narrow ones top to bottom, so the labels keep their width. Frames are
 * keyed by Step id; Steps sharing it animate from one frame to the next.
 */
export function timelineVisual(frames: Readonly<Record<string, TimelineFrame>>): Visual {
  return designedVisual('lane', frames)
}
